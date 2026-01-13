import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Shield, 
  Users, 
  UserPlus, 
  Edit, 
  Trash2, 
  Fingerprint, 
  Loader2,
  Search,
  Mail,
  Key,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  Smartphone
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useWebAuthn } from "@/hooks/useWebAuthn";
import { supabase } from "@/integrations/supabase/client";
import { FingerprintRegistrationDialog } from "@/components/auth/FingerprintRegistrationDialog";
import { z } from "zod";

// Validation schemas
const addUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  role: z.enum(['admin', 'teacher', 'moderator', 'user']),
});

type UIRole = 'admin' | 'teacher' | 'moderator' | 'user';
type DbRole = 'admin' | 'teacher' | 'student';

interface UserWithRole {
  id: string;
  email: string;
  fullName: string;
  role: UIRole;
  hasFingerprint: boolean;
  createdAt: string;
}

interface FingerprintCredential {
  id: string;
  user_id: string;
  device_name: string | null;
  created_at: string;
  last_used_at: string | null;
}

const AuthManagement = () => {
  const { toast } = useToast();
  const { user, loading, userRole } = useAuth();
  const { getCredentials, deleteCredential, isSupported } = useWebAuthn();
  
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isFingerprintDialogOpen, setIsFingerprintDialogOpen] = useState(false);
  const [isFingerprintManageDialogOpen, setIsFingerprintManageDialogOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  
  // Form states
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [editRole, setEditRole] = useState<UIRole>('user');
  const [newUser, setNewUser] = useState({ email: '', password: '', fullName: '', role: 'user' as UIRole });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userFingerprints, setUserFingerprints] = useState<FingerprintCredential[]>([]);

  // Fetch users with roles
  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      // Get all user roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      // Get profiles for display names
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (profilesError) throw profilesError;

      // Get fingerprint credentials
      const { data: credentials, error: credError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('credential_type', 'fingerprint');

      if (credError) throw credError;

      // Map to UserWithRole
      const userMap = new Map<string, UserWithRole>();

      roles?.forEach(role => {
        const profile = profiles?.find(p => p['roll number'] === role.user_id);
        const hasFingerprint = credentials?.some(c => c.user_id === role.user_id) || false;
        
        let uiRole: UIRole = 'user';
        if (role.role === 'admin') uiRole = 'admin';
        else if (role.role === 'teacher') uiRole = 'teacher';
        else uiRole = 'user';

        userMap.set(role.user_id, {
          id: role.user_id,
          email: profile?.email || 'Unknown',
          fullName: profile?.full_name || 'Unknown User',
          role: uiRole,
          hasFingerprint,
          createdAt: role.created_at || new Date().toISOString(),
        });
      });

      setUsers(Array.from(userMap.values()));
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (userRole === 'admin') {
      fetchUsers();
    }
  }, [userRole]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const result = addUserSchema.safeParse(newUser);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        errors[err.path[0] as string] = err.message;
      });
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: newUser.email,
        password: newUser.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: newUser.fullName,
            role: newUser.role,
          },
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        const dbRole: DbRole = newUser.role === 'user' || newUser.role === 'moderator' 
          ? 'student' 
          : newUser.role as DbRole;

        const { error: roleError } = await supabase
          .from('user_roles')
          .insert([{
            user_id: authData.user.id,
            role: dbRole,
          }]);

        if (roleError) throw roleError;

        toast({
          title: "User Added",
          description: `${newUser.email} has been added successfully.`,
        });

        setIsAddDialogOpen(false);
        setNewUser({ email: '', password: '', fullName: '', role: 'user' });
        fetchUsers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add user",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditRole = async () => {
    if (!selectedUser) return;
    
    setIsSubmitting(true);

    try {
      const dbRole: DbRole = editRole === 'user' || editRole === 'moderator' 
        ? 'student' 
        : editRole as DbRole;

      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', selectedUser.id)
        .maybeSingle();

      if (existingRole) {
        const { error } = await supabase
          .from('user_roles')
          .update({ role: dbRole })
          .eq('user_id', selectedUser.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_roles')
          .insert([{ user_id: selectedUser.id, role: dbRole }]);

        if (error) throw error;
      }

      toast({
        title: "Role Updated",
        description: `Role updated to ${editRole} successfully.`,
      });

      setIsEditDialogOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update role",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;

    setIsSubmitting(true);

    try {
      const { error: roleError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', deleteUserId);

      if (roleError) throw roleError;

      toast({
        title: "User Removed",
        description: "User role has been removed.",
      });

      setDeleteUserId(null);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove user",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenFingerprintManage = async (targetUser: UserWithRole) => {
    setSelectedUser(targetUser);
    const credentials = await getCredentials(targetUser.id);
    setUserFingerprints(credentials as FingerprintCredential[]);
    setIsFingerprintManageDialogOpen(true);
  };

  const handleDeleteFingerprint = async (credentialId: string) => {
    const success = await deleteCredential(credentialId);
    
    if (success) {
      toast({
        title: "Fingerprint Removed",
        description: "Biometric credential has been removed.",
      });
      if (selectedUser) {
        const credentials = await getCredentials(selectedUser.id);
        setUserFingerprints(credentials as FingerprintCredential[]);
      }
      fetchUsers();
    } else {
      toast({
        title: "Error",
        description: "Failed to remove fingerprint.",
        variant: "destructive",
      });
    }
  };

  const handleAddFingerprint = (targetUser: UserWithRole) => {
    setSelectedUser(targetUser);
    setIsFingerprintDialogOpen(true);
  };

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadgeVariant = (role: UIRole) => {
    switch (role) {
      case 'admin': return 'default';
      case 'teacher': return 'secondary';
      default: return 'outline';
    }
  };

  const getRoleColor = (role: UIRole) => {
    switch (role) {
      case 'admin': return 'bg-primary/20 text-primary border-primary/30';
      case 'teacher': return 'bg-accent/20 text-accent border-accent/30';
      default: return 'bg-secondary text-muted-foreground border-border';
    }
  };

  // Don't render if not admin
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (userRole !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md glass-card-premium">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 rounded-full bg-destructive/10 w-fit">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <CardTitle className="text-foreground">Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access this page.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="relative container px-4 py-8 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary/10">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h1 className="text-3xl font-bold text-foreground">Auth Management</h1>
              </div>
              <p className="text-muted-foreground">
                Manage users, roles, and biometric authentication
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={fetchUsers}
                disabled={isLoadingUsers}
                className="border-border/50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingUsers ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-card-premium border-border/50">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">Add New User</DialogTitle>
                    <DialogDescription>
                      Create a new user account with specified role
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddUser} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName" className="text-foreground">Full Name</Label>
                      <Input
                        id="fullName"
                        value={newUser.fullName}
                        onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                        placeholder="Enter full name"
                        className="bg-secondary/50 border-border/50"
                      />
                      {formErrors.fullName && (
                        <p className="text-sm text-destructive">{formErrors.fullName}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-foreground">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newUser.email}
                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                        placeholder="Enter email address"
                        className="bg-secondary/50 border-border/50"
                      />
                      {formErrors.email && (
                        <p className="text-sm text-destructive">{formErrors.email}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-foreground">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                        placeholder="Enter password"
                        className="bg-secondary/50 border-border/50"
                      />
                      {formErrors.password && (
                        <p className="text-sm text-destructive">{formErrors.password}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role" className="text-foreground">Role</Label>
                      <Select
                        value={newUser.role}
                        onValueChange={(value: UIRole) => setNewUser({ ...newUser, role: value })}
                      >
                        <SelectTrigger className="bg-secondary/50 border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="teacher">Teacher</SelectItem>
                          <SelectItem value="moderator">Moderator</SelectItem>
                          <SelectItem value="user">User</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={isSubmitting} className="w-full">
                        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create User'}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
        >
          <Card className="glass-card border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{users.length}</p>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/10">
                  <Fingerprint className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {users.filter(u => u.hasFingerprint).length}
                  </p>
                  <p className="text-sm text-muted-foreground">With Fingerprint</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {users.filter(u => u.role === 'admin').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Administrators</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name or email..."
              className="pl-10 h-12 bg-card/50 border-border/50 rounded-xl"
            />
          </div>
        </motion.div>

        {/* Users List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-3"
        >
          <AnimatePresence mode="popLayout">
            {isLoadingUsers ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-12 text-center">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No users found</p>
                </CardContent>
              </Card>
            ) : (
              filteredUsers.map((targetUser, index) => (
                <motion.div
                  key={targetUser.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="glass-card border-border/50 hover:border-primary/30 transition-all duration-300 group">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          {/* Avatar */}
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center shrink-0">
                            <span className="text-lg font-bold text-primary">
                              {targetUser.fullName.charAt(0).toUpperCase()}
                            </span>
                          </div>

                          {/* User Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-foreground truncate">
                                {targetUser.fullName}
                              </p>
                              {targetUser.hasFingerprint && (
                                <Fingerprint className="h-4 w-4 text-primary shrink-0" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              <span className="truncate">{targetUser.email}</span>
                            </div>
                          </div>

                          {/* Role Badge */}
                          <Badge className={`shrink-0 ${getRoleColor(targetUser.role)}`}>
                            {targetUser.role.charAt(0).toUpperCase() + targetUser.role.slice(1)}
                          </Badge>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          {/* Fingerprint Management */}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenFingerprintManage(targetUser)}
                            className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                          >
                            <Fingerprint className="h-4 w-4" />
                          </Button>

                          {/* Edit Role */}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedUser(targetUser);
                              setEditRole(targetUser.role);
                              setIsEditDialogOpen(true);
                            }}
                            className="text-muted-foreground hover:text-accent hover:bg-accent/10"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>

                          {/* Delete */}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteUserId(targetUser.id)}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            disabled={targetUser.id === user?.id}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Edit Role Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="glass-card-premium border-border/50">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit User Role</DialogTitle>
            <DialogDescription>
              Change role for {selectedUser?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-foreground">Select Role</Label>
              <Select value={editRole} onValueChange={(value: UIRole) => setEditRole(value)}>
                <SelectTrigger className="bg-secondary/50 border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="moderator">Moderator</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditRole} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation */}
      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent className="glass-card-premium border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Remove User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this user's role? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Fingerprint Management Dialog */}
      <Dialog open={isFingerprintManageDialogOpen} onOpenChange={setIsFingerprintManageDialogOpen}>
        <DialogContent className="glass-card-premium border-border/50 max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10">
                <Fingerprint className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-foreground">Fingerprint Management</DialogTitle>
                <DialogDescription>
                  {selectedUser?.email}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {!isSupported ? (
              <div className="text-center py-6">
                <Smartphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Fingerprint authentication is not supported on this device.
                </p>
              </div>
            ) : userFingerprints.length === 0 ? (
              <div className="text-center py-6">
                <Fingerprint className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  No fingerprints registered
                </p>
                <Button
                  onClick={() => selectedUser && handleAddFingerprint(selectedUser)}
                  className="bg-gradient-to-r from-primary to-primary/80"
                >
                  <Fingerprint className="h-4 w-4 mr-2" />
                  Add Fingerprint
                </Button>
              </div>
            ) : (
              <>
                {userFingerprints.map((fp) => (
                  <Card key={fp.id} className="bg-secondary/30 border-border/50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <Fingerprint className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-sm">
                              {fp.device_name || 'Fingerprint'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Added {new Date(fp.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteFingerprint(fp.id)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button
                  onClick={() => selectedUser && handleAddFingerprint(selectedUser)}
                  variant="outline"
                  className="w-full"
                >
                  <Fingerprint className="h-4 w-4 mr-2" />
                  Add Another Fingerprint
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Fingerprint Registration Dialog */}
      {selectedUser && (
        <FingerprintRegistrationDialog
          open={isFingerprintDialogOpen}
          onOpenChange={setIsFingerprintDialogOpen}
          userId={selectedUser.id}
          userName={selectedUser.fullName}
          userEmail={selectedUser.email}
          onSuccess={() => {
            fetchUsers();
            if (selectedUser) {
              handleOpenFingerprintManage(selectedUser);
            }
          }}
        />
      )}
    </div>
  );
};

export default AuthManagement;
