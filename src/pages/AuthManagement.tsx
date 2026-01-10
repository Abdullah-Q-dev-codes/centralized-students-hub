import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UserPlus, Users, Shield, Trash2, Edit, 
  Loader2, Search, ChevronDown, AlertTriangle,
  ShieldCheck, GraduationCap, User, Fingerprint
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useWebAuthn } from '@/hooks/useWebAuthn';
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

type AppRole = 'admin' | 'teacher' | 'student' | 'moderator' | 'user';
type DbRole = 'admin' | 'teacher' | 'student';

interface UserWithRole {
  id: string;
  email: string;
  created_at: string;
  role: AppRole | null;
  full_name: string | null;
  hasFingerprint?: boolean;
}

const addUserSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }),
  password: z.string().min(8, { message: "Password must be at least 8 characters" }),
  fullName: z.string().trim().min(2, { message: "Name must be at least 2 characters" }),
  role: z.enum(['admin', 'teacher', 'user', 'moderator']),
});

const AuthManagement = () => {
  const { toast } = useToast();
  const { isAdmin, user: currentUser } = useAuth();
  const { registerCredential, deleteCredential, getCredentials, isSupported, isLoading: webAuthnLoading } = useWebAuthn();
  
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFingerprintDialogOpen, setIsFingerprintDialogOpen] = useState(false);
  const [fingerprintUser, setFingerprintUser] = useState<UserWithRole | null>(null);
  const [userCredentials, setUserCredentials] = useState<any[]>([]);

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
      
      // Fetch user roles
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch profiles for user info
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (profilesError) throw profilesError;

      // Fetch user credentials to check fingerprint status
      const { data: credentialsData } = await supabase
        .from('user_credentials')
        .select('user_id');

      const usersWithCredentials = new Set(credentialsData?.map(c => c.user_id) || []);

      // Combine the data
      const usersWithRoles: UserWithRole[] = profilesData.map((profile: any) => {
        const roleRecord = rolesData?.find((r: any) => r.user_id === profile['roll number']);
        return {
          id: profile['roll number'],
          email: profile.email,
          created_at: new Date().toISOString(),
          role: roleRecord?.role as AppRole || null,
          full_name: profile.full_name,
          hasFingerprint: usersWithCredentials.has(profile['roll number']),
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

  const handleOpenFingerprintDialog = async (user: UserWithRole) => {
    setFingerprintUser(user);
    const credentials = await getCredentials(user.id);
    setUserCredentials(credentials);
    setIsFingerprintDialogOpen(true);
  };

  const handleRegisterFingerprint = async () => {
    if (!fingerprintUser) return;

    const success = await registerCredential(
      fingerprintUser.id,
      fingerprintUser.full_name || 'Unknown',
      fingerprintUser.email
    );

    if (success) {
      toast({
        title: "Fingerprint Registered",
        description: `Fingerprint has been registered for ${fingerprintUser.email}`,
      });
      const credentials = await getCredentials(fingerprintUser.id);
      setUserCredentials(credentials);
      fetchUsers();
    } else {
      toast({
        title: "Registration Failed",
        description: "Failed to register fingerprint. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteFingerprint = async (credentialId: string) => {
    const success = await deleteCredential(credentialId);
    
    if (success) {
      toast({
        title: "Fingerprint Removed",
        description: "Fingerprint credential has been removed.",
      });
      if (fingerprintUser) {
        const credentials = await getCredentials(fingerprintUser.id);
        setUserCredentials(credentials);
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

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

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
      // Create user via Supabase Auth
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
        // Map role to DB-compatible role
        const dbRole: DbRole = newUser.role === 'user' || newUser.role === 'moderator' 
          ? 'student' 
          : newUser.role as DbRole;

        // Add role to user_roles table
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
      // Map role to DB-compatible role
      const dbRole: DbRole = editRole === 'user' || editRole === 'moderator' 
        ? 'student' 
        : editRole as DbRole;

      // Check if role exists, then update or insert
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
      // Delete user role first
      const { error: roleError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', deleteUserId);

      if (roleError) throw roleError;

      toast({
        title: "User Role Removed",
        description: "User role has been removed. Note: Full user deletion requires Supabase dashboard access.",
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

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card rounded-2xl p-8 text-center space-y-4 max-w-md"
        >
          <div className="mx-auto w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="text-muted-foreground">
            Only administrators can access the Authentication Management module.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-2">
          <h1 className="text-4xl font-bold">
            <span className="gradient-text">Authentication</span>
            <span className="text-foreground"> Management</span>
          </h1>
          <p className="text-muted-foreground flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Manage users, roles, and access permissions
          </p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25">
              <UserPlus className="h-5 w-5 mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-border">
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
                  className="bg-secondary/50"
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
                  className="bg-secondary/50"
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
                  className="bg-secondary/50"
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
                  <SelectTrigger className="bg-secondary/50">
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
          className="pl-10 bg-secondary/50"
        />
      </motion.div>

      {/* Users List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card rounded-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Users</h2>
            <span className="text-sm text-muted-foreground">({filteredUsers.length})</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No users found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            <AnimatePresence>
              {filteredUsers.map((user, index) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                        {getRoleIcon(user.role)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground">{user.full_name || 'Unknown'}</p>
                          {user.hasFingerprint && (
                            <span title="Fingerprint registered">
                              <Fingerprint className="h-4 w-4 text-primary" />
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getRoleBadgeClass(user.role)}`}>
                        {user.role || 'No Role'}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenFingerprintDialog(user)}
                        className={user.hasFingerprint ? "text-primary hover:text-primary/80" : "text-muted-foreground hover:text-primary"}
                        title={user.hasFingerprint ? "Manage fingerprint" : "Add fingerprint"}
                      >
                        <Fingerprint className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedUser(user);
                          setEditRole(user.role || 'user');
                          setIsEditDialogOpen(true);
                        }}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteUserId(user.id)}
                        disabled={user.id === currentUser?.id}
                        className="text-muted-foreground hover:text-destructive disabled:opacity-30"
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
        <DialogContent className="glass-card border-border">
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
                <SelectTrigger className="bg-secondary/50">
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
        <AlertDialogContent className="glass-card border-border">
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

      {/* Fingerprint Management Dialog */}
      <Dialog open={isFingerprintDialogOpen} onOpenChange={setIsFingerprintDialogOpen}>
        <DialogContent className="glass-card border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Fingerprint className="h-6 w-6 text-primary" />
              Fingerprint Management
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Manage fingerprint credentials for {fingerprintUser?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {!isSupported && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 text-sm text-destructive">
                Fingerprint authentication is not supported on this device/browser.
              </div>
            )}
            
            {userCredentials.length > 0 ? (
              <div className="space-y-2">
                <Label>Registered Fingerprints</Label>
                <div className="space-y-2">
                  {userCredentials.map((cred) => (
                    <div 
                      key={cred.id} 
                      className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Fingerprint className="h-5 w-5 text-primary" />
                        <div>
                          <p className="text-sm font-medium">{cred.device_name || 'Unknown Device'}</p>
                          <p className="text-xs text-muted-foreground">
                            Added: {new Date(cred.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteFingerprint(cred.id)}
                        className="text-muted-foreground hover:text-destructive"
                        disabled={webAuthnLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Fingerprint className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No fingerprint registered for this user</p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsFingerprintDialogOpen(false)}
                className="flex-1"
              >
                Close
              </Button>
              <Button 
                onClick={handleRegisterFingerprint} 
                className="flex-1"
                disabled={!isSupported || webAuthnLoading}
              >
                {webAuthnLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Fingerprint className="h-4 w-4 mr-2" />
                    Add Fingerprint
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AuthManagement;
