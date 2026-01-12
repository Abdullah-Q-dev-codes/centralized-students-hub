import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UserPlus, Users, Shield, Trash2, Edit, 
  Loader2, Search, AlertTriangle,
  ShieldCheck, GraduationCap, User, KeyRound,
  CheckCircle, Lock, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useSecurePIN } from '@/hooks/useSecurePIN';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { z } from 'zod';
import { PINRegistrationDialog } from '@/components/auth/PINRegistrationDialog';

type AppRole = 'admin' | 'teacher' | 'student' | 'moderator' | 'user';
type DbRole = 'admin' | 'teacher' | 'student';

interface UserWithRole {
  id: string;
  email: string;
  created_at: string;
  role: AppRole | null;
  full_name: string | null;
  hasPIN?: boolean;
}

const addUserSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }),
  password: z.string().min(8, { message: "Password must be at least 8 characters" }),
  fullName: z.string().trim().min(2, { message: "Name must be at least 2 characters" }),
  role: z.enum(['admin', 'teacher', 'user', 'moderator']),
});

const AuthManagement = () => {
  const { toast } = useToast();
  const { isAdmin, user: currentUser, loading: authLoading, userRole } = useAuth();
  const { getPINCredentials, deletePIN, isLoading: pinLoading } = useSecurePIN();
  
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPINDialogOpen, setIsPINDialogOpen] = useState(false);
  const [pinUser, setPINUser] = useState<UserWithRole | null>(null);
  const [userPINCredentials, setUserPINCredentials] = useState<any[]>([]);
  const [isPINManageDialogOpen, setIsPINManageDialogOpen] = useState(false);

  // Form states
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'user' as AppRole,
  });
  const [editRole, setEditRole] = useState<AppRole>('user');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (profilesError) throw profilesError;

      // Fetch PIN credentials to check PIN status
      const { data: credentialsData } = await supabase
        .from('user_credentials')
        .select('user_id')
        .eq('credential_type', 'secure_pin');

      const usersWithPIN = new Set(credentialsData?.map(c => c.user_id) || []);

      const usersWithRoles: UserWithRole[] = profilesData.map((profile: any) => {
        const roleRecord = rolesData?.find((r: any) => r.user_id === profile['roll number']);
        return {
          id: profile['roll number'],
          email: profile.email,
          created_at: new Date().toISOString(),
          role: roleRecord?.role as AppRole || null,
          full_name: profile.full_name,
          hasPIN: usersWithPIN.has(profile['roll number']),
        };
      });

      setUsers(usersWithRoles);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPINManageDialog = async (user: UserWithRole) => {
    setPINUser(user);
    const credentials = await getPINCredentials(user.id);
    setUserPINCredentials(credentials);
    setIsPINManageDialogOpen(true);
  };

  const handleRegisterPIN = (user: UserWithRole) => {
    setPINUser(user);
    setIsPINDialogOpen(true);
  };

  const handleDeletePIN = async (credentialId: string) => {
    const success = await deletePIN(credentialId);
    
    if (success) {
      toast({
        title: "PIN Removed",
        description: "Secure PIN credential has been removed.",
      });
      if (pinUser) {
        const credentials = await getPINCredentials(pinUser.id);
        setUserPINCredentials(credentials);
      }
      fetchUsers();
    } else {
      toast({
        title: "Error",
        description: "Failed to remove PIN.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!authLoading && userRole === 'admin') {
      fetchUsers();
    }
  }, [authLoading, userRole]);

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
        title: "User Role Removed",
        description: "User role has been removed.",
      });

      setDeleteUserId(null);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleIcon = (role: AppRole | null) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck className="h-4 w-4 text-primary" />;
      case 'teacher':
        return <GraduationCap className="h-4 w-4 text-blue-400" />;
      case 'moderator':
        return <Shield className="h-4 w-4 text-amber-400" />;
      default:
        return <User className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getRoleBadgeClass = (role: AppRole | null) => {
    switch (role) {
      case 'admin':
        return 'bg-primary/20 text-primary border-primary/30';
      case 'teacher':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'moderator':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verifying access...</p>
        </motion.div>
      </div>
    );
  }

  // Only show access denied after auth is confirmed
  if (!authLoading && userRole !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card-premium rounded-3xl p-8 text-center space-y-6 max-w-md relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-destructive/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-destructive/10 rounded-full blur-3xl" />
          
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="relative mx-auto w-20 h-20 rounded-2xl bg-destructive/20 flex items-center justify-center"
          >
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </motion.div>
          
          <div className="relative space-y-2">
            <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
            <p className="text-muted-foreground">
              Only administrators can access the Authentication Management module.
            </p>
          </div>
          
          <div className="relative flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Lock className="h-4 w-4" />
            <span>Protected Area</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 space-y-8 relative">
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30"
            >
              <Shield className="h-6 w-6 text-primary-foreground" />
            </motion.div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold">
                <span className="gradient-text">Authentication</span>
                <span className="text-foreground"> Management</span>
              </h1>
              <p className="text-muted-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Manage users, roles, and secure PIN access
              </p>
            </div>
          </div>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-premium text-primary-foreground shadow-lg shadow-primary/25">
              <UserPlus className="h-5 w-5 mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card-premium border-border">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold gradient-text">Add New User</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Create a new user account with role assignment
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddUser} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  value={newUser.fullName}
                  onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                  placeholder="John Doe"
                  className="bg-secondary/30 border-border/50"
                />
                {formErrors.fullName && (
                  <p className="text-sm text-destructive">{formErrors.fullName}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="user@example.com"
                  className="bg-secondary/30 border-border/50"
                />
                {formErrors.email && (
                  <p className="text-sm text-destructive">{formErrors.email}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="••••••••"
                  className="bg-secondary/30 border-border/50"
                />
                {formErrors.password && (
                  <p className="text-sm text-destructive">{formErrors.password}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value) => setNewUser({ ...newUser, role: value as AppRole })}
                >
                  <SelectTrigger className="bg-secondary/30 border-border/50">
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
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add User'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative max-w-md"
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search users..."
          className="pl-10 bg-secondary/30 border-border/50 focus:border-primary"
        />
      </motion.div>

      {/* Users List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card-premium rounded-2xl overflow-hidden relative"
      >
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">Users</h2>
              <p className="text-sm text-muted-foreground">{filteredUsers.length} users found</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground">Loading users...</p>
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Users className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg">No users found</p>
            <p className="text-sm">Try adjusting your search</p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            <AnimatePresence>
              {filteredUsers.map((user, index) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.03 }}
                  className="p-4 hover:bg-secondary/20 transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <motion.div 
                        whileHover={{ scale: 1.05 }}
                        className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center ring-2 ring-border/50 group-hover:ring-primary/30 transition-all"
                      >
                        <span className="text-lg font-bold text-primary">
                          {user.full_name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </motion.div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground">{user.full_name || 'Unknown'}</p>
                          {user.hasPIN && (
                            <span title="Secure PIN registered" className="flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                              <KeyRound className="h-3 w-3" />
                              PIN
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-medium border ${getRoleBadgeClass(user.role)} flex items-center gap-1.5`}>
                        {getRoleIcon(user.role)}
                        {user.role || 'No Role'}
                      </span>
                      
                      {/* PIN Management Button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => user.hasPIN ? handleOpenPINManageDialog(user) : handleRegisterPIN(user)}
                        className={user.hasPIN 
                          ? "text-primary hover:text-primary/80 hover:bg-primary/10" 
                          : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                        }
                        title={user.hasPIN ? "Manage PIN" : "Add PIN"}
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedUser(user);
                          setEditRole(user.role || 'user');
                          setIsEditDialogOpen(true);
                        }}
                        className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteUserId(user.id)}
                        disabled={user.id === currentUser?.id}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Edit Role Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="glass-card-premium border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Edit User Role</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Change the role for {selectedUser?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={editRole} onValueChange={(value) => setEditRole(value as AppRole)}>
                <SelectTrigger className="bg-secondary/30 border-border/50">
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
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button onClick={handleEditRole} className="flex-1" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent className="glass-card-premium border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the user's role. To fully delete the user account, 
              you'll need to use the Supabase dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* PIN Management Dialog */}
      <Dialog open={isPINManageDialogOpen} onOpenChange={setIsPINManageDialogOpen}>
        <DialogContent className="glass-card-premium border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <KeyRound className="h-6 w-6 text-primary" />
              PIN Management
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Manage secure PIN for {pinUser?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {userPINCredentials.length > 0 ? (
              <div className="space-y-2">
                <Label>Registered PINs</Label>
                <div className="space-y-2">
                  {userPINCredentials.map((cred) => (
                    <motion.div 
                      key={cred.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center justify-between p-4 bg-secondary/30 rounded-xl border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                          <KeyRound className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-success" />
                            Secure PIN Active
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Created: {new Date(cred.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeletePIN(cred.id)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        disabled={pinLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <KeyRound className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg">No PIN registered</p>
                <p className="text-sm">Create a secure PIN for this user</p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsPINManageDialogOpen(false)}
                className="flex-1"
              >
                Close
              </Button>
              <Button 
                onClick={() => {
                  setIsPINManageDialogOpen(false);
                  handleRegisterPIN(pinUser!);
                }} 
                className="flex-1"
                disabled={pinLoading}
              >
                <KeyRound className="h-4 w-4 mr-2" />
                {userPINCredentials.length > 0 ? 'Add New PIN' : 'Create PIN'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* PIN Registration Dialog */}
      {pinUser && (
        <PINRegistrationDialog
          open={isPINDialogOpen}
          onOpenChange={setIsPINDialogOpen}
          userId={pinUser.id}
          userEmail={pinUser.email}
          onSuccess={() => {
            fetchUsers();
          }}
        />
      )}
    </div>
  );
};

export default AuthManagement;
