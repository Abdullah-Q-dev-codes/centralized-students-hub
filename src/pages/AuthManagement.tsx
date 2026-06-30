import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Shield, Users, UserPlus, Edit, Trash2, Fingerprint, 
  Loader2, Search, Mail, RefreshCw, Hand, Plus, Sparkles,
  Activity, Clock, Eye, EyeOff, LogIn, LogOut, Settings, Lock, KeyRound, ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useTouchFingerprint, FingerprintCredential } from "@/hooks/useTouchFingerprint";
import { supabase } from "@/integrations/supabase/client";
import { TouchFingerprintRegisterDialog } from "@/components/auth/TouchFingerprintRegisterDialog";
import { TouchFingerprintScanner } from "@/components/auth/TouchFingerprintScanner";
import { AccessSettingsCard } from "@/components/auth/AccessSettingsCard";
import { ModuleAccessCard } from "@/components/auth/ModuleAccessCard";
import type { TouchData } from "@/hooks/useTouchFingerprint";

import { z } from "zod";



// Validation schemas
const addUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  role: z.enum(['admin', 'teacher', 'moderator', 'user', 'student']),
});

type UIRole = 'admin' | 'teacher' | 'moderator' | 'user' | 'student';
type DbRole = 'admin' | 'teacher' | 'student';

interface UserWithRole {
  id: string;
  email: string;
  fullName: string;
  role: UIRole;
  hasFingerprint: boolean;
  fingerprintCount: number;
  createdAt: string;
}

const AuthManagement = () => {
  const { toast } = useToast();
  const { user, loading, userRole } = useAuth();
  const { getUserFingerprints, deleteFingerprint, authenticateByFingerprint, error: touchFingerprintError } = useTouchFingerprint();
  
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
  const [activeTab, setActiveTab] = useState("users");
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);
  const [isClearLogsOpen, setIsClearLogsOpen] = useState(false);

  // Admin re-auth gate (must verify any admin email + password every session entry)
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [gateEmail, setGateEmail] = useState("");
  const [gatePassword, setGatePassword] = useState("");
  const [gateError, setGateError] = useState("");
  const [isVerifyingGate, setIsVerifyingGate] = useState(false);
  const [showGatePassword, setShowGatePassword] = useState(false);
  const [gateAuthMethod, setGateAuthMethod] = useState<'password' | 'fingerprint'>('password');
  const [gateFingerprintStatus, setGateFingerprintStatus] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [gateFingerprintMessage, setGateFingerprintMessage] = useState('');

  const handleVerifyGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError("");
    if (!gateEmail || !gatePassword) {
      setGateError("Enter both admin ID and password");
      return;
    }

    setIsVerifyingGate(true);

    // Preserve current session so we don't kick the logged-in user
    const { data: currentSession } = await supabase.auth.getSession();

    // Verify the credentials by attempting sign-in
    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email: gateEmail.trim(),
      password: gatePassword,
    });

    if (error || !signInData.user) {
      // Restore prior session if it was changed
      if (currentSession.session) {
        await supabase.auth.setSession({
          access_token: currentSession.session.access_token,
          refresh_token: currentSession.session.refresh_token,
        });
      }
      setIsVerifyingGate(false);
      setGateError("Invalid admin credentials. Access denied.");
      setGatePassword("");
      return;
    }

    // Check the verified user has admin role
    const { data: roleRow } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', signInData.user.id)
      .eq('role', 'admin')
      .maybeSingle();

    // Always restore the original session (don't switch accounts)
    if (currentSession.session && currentSession.session.access_token !== signInData.session?.access_token) {
      await supabase.auth.setSession({
        access_token: currentSession.session.access_token,
        refresh_token: currentSession.session.refresh_token,
      });
    }

    setIsVerifyingGate(false);

    if (!roleRow) {
      setGateError("This account does not have admin privileges.");
      setGatePassword("");
      return;
    }

    setIsUnlocked(true);
    setGateEmail("");
    setGatePassword("");
    toast({ title: "Access Granted", description: "Welcome to Auth Management" });
  };

  const handleGateFingerprintCapture = async (touchData: TouchData[]) => {
    setGateError("");
    if (!gateEmail.trim()) {
      setGateFingerprintStatus('error');
      setGateFingerprintMessage('Enter the admin ID before scanning');
      setTimeout(() => {
        setGateFingerprintStatus('scanning');
        setGateFingerprintMessage('Touch and hold the scanner');
      }, 1800);
      return;
    }

    setIsVerifyingGate(true);
    setGateFingerprintStatus('processing');
    setGateFingerprintMessage('Verifying admin fingerprint…');
    const { data: currentSession } = await supabase.auth.getSession();

    const result = await authenticateByFingerprint(touchData, gateEmail.trim());

    if (currentSession.session) {
      await supabase.auth.setSession({
        access_token: currentSession.session.access_token,
        refresh_token: currentSession.session.refresh_token,
      });
    }

    if (!result) {
      setIsVerifyingGate(false);
      setGateFingerprintStatus('error');
      setGateFingerprintMessage(touchFingerprintError || 'Fingerprint not recognized for this admin ID');
      setTimeout(() => {
        setGateFingerprintStatus('scanning');
        setGateFingerprintMessage('Touch and hold the scanner');
      }, 2200);
      return;
    }

    const { data: roleRow } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', result.userId)
      .eq('role', 'admin')
      .maybeSingle();

    setIsVerifyingGate(false);

    if (!roleRow) {
      setGateFingerprintStatus('error');
      setGateFingerprintMessage('Fingerprint verified, but this account is not an admin');
      setTimeout(() => {
        setGateFingerprintStatus('scanning');
        setGateFingerprintMessage('Touch and hold the scanner');
      }, 2200);
      return;
    }

    setGateFingerprintStatus('success');
    setGateFingerprintMessage('Admin fingerprint verified');
    setTimeout(() => {
      setIsUnlocked(true);
      setGateEmail("");
      setGateFingerprintStatus('idle');
      setGateFingerprintMessage('');
      toast({ title: "Fingerprint Access Granted", description: "Welcome to Auth Management" });
    }, 900);
  };

  const fetchActivityLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      setActivityLogs(data || []);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const handleDeleteActivityLog = async () => {
    if (!deleteLogId) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('activity_logs')
        .delete()
        .eq('id', deleteLogId);
      if (error) throw error;
      toast({ title: "Log Deleted", description: "The selected activity record was removed." });
      setDeleteLogId(null);
      await fetchActivityLogs();
    } catch (error: any) {
      toast({ title: "Delete Failed", description: error.message || "Failed to delete activity log", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearActivityLogs = async () => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('activity_logs')
        .delete()
        .not('id', 'is', null);
      if (error) throw error;
      toast({ title: "History Cleared", description: "All activity history has been deleted." });
      setIsClearLogsOpen(false);
      await fetchActivityLogs();
    } catch (error: any) {
      toast({ title: "Clear Failed", description: error.message || "Failed to clear activity history", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'activity' && userRole === 'admin') {
      fetchActivityLogs();
    }
  }, [activeTab, userRole]);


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

      // Get fingerprint credentials (touch fingerprints)
      const { data: credentials, error: credError } = await supabase
        .from('user_credentials')
        .select('*')
        .eq('credential_type', 'touch_fingerprint');

      if (credError) throw credError;

      // Map to UserWithRole
      const userMap = new Map<string, UserWithRole>();

      roles?.forEach(role => {
        const profile = profiles?.find(p => p.user_id === role.user_id);
        const userCredentials = credentials?.filter(c => c.user_id === role.user_id) || [];
        
        let uiRole: UIRole = 'user';
        if (role.role === 'admin') uiRole = 'admin';
        else if (role.role === 'teacher') uiRole = 'teacher';
        else if (role.role === 'student') uiRole = 'student';
        else uiRole = 'user';

        userMap.set(role.user_id, {
          id: role.user_id,
          email: profile?.email || 'Unknown',
          fullName: profile?.full_name || 'Unknown User',
          role: uiRole,
          hasFingerprint: userCredentials.length > 0,
          fingerprintCount: userCredentials.length,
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
      // Use the privileged edge function so the admin's session is NOT disturbed.
      const { data, error } = await supabase.functions.invoke('admin-create-user', {
        body: {
          email: newUser.email,
          password: newUser.password,
          fullName: newUser.fullName,
          role: newUser.role,
        },
      });

      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      toast({
        title: "✅ User Added Successfully",
        description: `${newUser.fullName} (${newUser.email}) has been added as ${newUser.role}.`,
      });

      setIsAddDialogOpen(false);
      setNewUser({ email: '', password: '', fullName: '', role: 'user' });
      await fetchUsers();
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
    const credentials = await getUserFingerprints(targetUser.id);
    setUserFingerprints(credentials);
    setIsFingerprintManageDialogOpen(true);
  };

  const handleDeleteFingerprint = async (credentialId: string) => {
    const success = await deleteFingerprint(credentialId);
    
    if (success) {
      toast({
        title: "Fingerprint Removed",
        description: "Touch fingerprint has been removed.",
      });
      if (selectedUser) {
        const credentials = await getUserFingerprints(selectedUser.id);
        setUserFingerprints(credentials);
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
              <Shield className="h-8 w-8 text-destructive" />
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

  // Admin password gate — verify ANY admin's email + password to unlock
  if (!isUnlocked) {
    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center p-4 bg-background relative overflow-hidden aurora-bg noise-overlay">
        {/* Animated background orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-[420px] h-[420px] bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute top-1/3 -right-24 w-[380px] h-[380px] bg-accent/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
          <div className="absolute -bottom-24 left-1/4 w-[460px] h-[460px] bg-[hsl(var(--warning))]/15 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
          <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] bg-[hsl(var(--gold))]/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '3s' }} />
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
              backgroundImage:
                'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 75%)',
            }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative w-full max-w-md sm:max-w-lg"
        >
          {/* Outer conic glow */}
          <div className="absolute -inset-[1.5px] rounded-[26px] opacity-60 blur-[2px] conic-ring" />

          <div className="relative glass-card-premium rounded-[24px] p-7 sm:p-10 shadow-2xl border border-white/10 overflow-hidden">
            <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

            {/* Logo */}
            <div className="text-center mb-7">
              <div className="inline-flex items-center justify-center mb-4 relative">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary via-[hsl(var(--gold))] to-accent blur-xl opacity-60 animate-pulse-slow" />
                <div className="relative p-4 rounded-2xl bg-gradient-to-br from-primary via-primary/85 to-accent shadow-2xl shadow-primary/40 animate-float">
                  <ShieldCheck className="h-10 w-10 text-primary-foreground" />
                  <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[hsl(var(--gold))] shadow-lg shadow-[hsl(var(--gold))]/60 animate-pulse" />
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text-rainbow mb-1.5 tracking-tight flex items-center justify-center gap-2">
                Secure Access
                <Sparkles className="h-5 w-5 text-accent animate-pulse" />
              </h1>
              <p className="text-muted-foreground text-sm flex items-center justify-center gap-2">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-primary/40" />
                Admin Verification Required
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-accent/40" />
              </p>
            </div>

            <div className="relative grid grid-cols-2 gap-1 mb-6 p-1.5 bg-secondary/40 backdrop-blur rounded-2xl border border-white/5">
              <button
                type="button"
                onClick={() => {
                  setGateAuthMethod('password');
                  setGateError('');
                  setGateFingerprintStatus('idle');
                }}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all duration-300 ${
                  gateAuthMethod === 'password'
                    ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/30 scale-[1.02]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <KeyRound className="h-4 w-4" /> Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setGateAuthMethod('fingerprint');
                  setGateError('');
                  setGateFingerprintStatus('scanning');
                  setGateFingerprintMessage('Touch and hold the scanner');
                }}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all duration-300 ${
                  gateAuthMethod === 'fingerprint'
                    ? 'bg-gradient-to-r from-accent to-accent/80 text-accent-foreground shadow-lg shadow-accent/30 scale-[1.02]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Fingerprint className="h-4 w-4" /> Fingerprint
              </button>
            </div>

            <div className="space-y-1.5 mb-4">
              <Label htmlFor="gate-email" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-primary" /> Admin ID
              </Label>
              <div className="relative group">
                <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-primary/40 via-accent/40 to-[hsl(var(--gold))]/40 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity" />
                <Input
                  id="gate-email"
                  type="email"
                  value={gateEmail}
                  onChange={(e) => setGateEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="email"
                  autoFocus
                  required
                  className="relative h-12 bg-secondary/60 border-border/40 focus:border-primary/60 rounded-xl"
                  style={{ fontSize: '16px' }}
                />
              </div>
            </div>

            {gateAuthMethod === 'password' ? (
              <form onSubmit={handleVerifyGate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="gate-password" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-primary" /> Password
                  </Label>
                  <div className="relative group">
                    <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-primary/40 via-accent/40 to-[hsl(var(--gold))]/40 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity" />
                    <Input
                      id="gate-password"
                      type={showGatePassword ? 'text' : 'password'}
                      value={gatePassword}
                      onChange={(e) => setGatePassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      className="relative h-12 bg-secondary/60 border-border/40 focus:border-primary/60 rounded-xl pr-11"
                      style={{ fontSize: '16px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowGatePassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-primary transition-colors z-10"
                      aria-label={showGatePassword ? 'Hide password' : 'Show password'}
                      tabIndex={-1}
                    >
                      {showGatePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {gateError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -6, height: 0 }}
                      className="flex items-center gap-2 text-sm text-destructive font-medium bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2"
                    >
                      <Shield className="h-4 w-4 shrink-0" />
                      <span>{gateError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button
                  type="submit"
                  disabled={isVerifyingGate || !gatePassword || !gateEmail}
                  className="btn-premium w-full h-12 text-base text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-shadow"
                >
                  {isVerifyingGate ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Verifying…</>
                  ) : (
                    <><ShieldCheck className="h-4 w-4 mr-2" /> Unlock Access</>
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-4 animate-fade-in">
                <div className="rounded-2xl border border-accent/25 bg-accent/10 px-4 py-3 text-center">
                  <p className="text-sm font-medium text-foreground">Admin biometric verification</p>
                  <p className="text-xs text-muted-foreground">Use a registered touch fingerprint for this admin ID.</p>
                </div>
                <TouchFingerprintScanner
                  onCapture={handleGateFingerprintCapture}
                  isScanning={gateFingerprintStatus === 'scanning'}
                  status={
                    gateFingerprintStatus === 'processing' ? 'scanning' :
                    gateFingerprintStatus === 'success' ? 'success' :
                    gateFingerprintStatus === 'error' ? 'error' :
                    gateFingerprintStatus === 'scanning' ? 'scanning' : 'idle'
                  }
                  statusMessage={gateFingerprintMessage}
                  size="md"
                />
                {gateFingerprintStatus === 'error' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setGateFingerprintStatus('scanning');
                      setGateFingerprintMessage('Touch and hold the scanner');
                    }}
                    className="w-full h-11 rounded-xl border-accent/40 text-accent hover:bg-accent/10"
                  >
                    <Fingerprint className="h-4 w-4 mr-2" /> Try Fingerprint Again
                  </Button>
                )}
              </div>
            )}

            <div className="mt-7 pt-5 border-t border-white/5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5 text-[hsl(var(--gold))]" />
              <span>End-to-end credential verification</span>
            </div>
          </div>

          <p className="text-center text-[11px] text-muted-foreground/60 mt-5 tracking-wide uppercase">
            © EduTrack · Admin Console
          </p>
        </motion.div>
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
                <Sparkles className="h-5 w-5 text-accent animate-pulse" />
              </div>
              <p className="text-muted-foreground">
                Manage users, roles, and touch fingerprint authentication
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
                         <SelectItem value="student">Student</SelectItem>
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

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid bg-secondary/50 rounded-xl p-1">
            <TabsTrigger value="users" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="h-4 w-4" /> <span className="hidden sm:inline">User Management</span><span className="sm:hidden">Users</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Activity className="h-4 w-4" /> <span className="hidden sm:inline">Behavior Tracing</span><span className="sm:hidden">Activity</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Settings className="h-4 w-4" /> <span>Access</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
        >
          <Card className="glass-card border-border/50 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
            <CardContent className="p-6 relative">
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
          <Card className="glass-card border-border/50 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-accent/10 rounded-full blur-2xl" />
            <CardContent className="p-6 relative">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/10">
                  <Hand className="h-6 w-6 text-accent" />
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
          <Card className="glass-card border-border/50 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
            <CardContent className="p-6 relative">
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
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center shrink-0 ring-2 ring-primary/10">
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
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10">
                                  <Fingerprint className="h-3 w-3 text-primary" />
                                  <span className="text-xs text-primary font-medium">{targetUser.fingerprintCount}</span>
                                </div>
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
          </TabsContent>

          {/* Behavior Tracing Tab */}
          <TabsContent value="activity" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-accent/10">
                  <Eye className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">Activity History</h2>
                  <p className="text-sm text-muted-foreground">Track user actions across all modules</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={fetchActivityLogs} disabled={isLoadingLogs} className="border-border/50 flex-1 sm:flex-none">
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setIsClearLogsOpen(true)}
                  disabled={isLoadingLogs || activityLogs.length === 0}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear All
                </Button>
              </div>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder="Search by user, action, or module..."
                className="pl-10 h-12 bg-card/50 border-border/50 rounded-xl"
              />
            </div>

            {isLoadingLogs ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : activityLogs.length === 0 ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-12 text-center">
                  <Activity className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-lg font-semibold text-foreground mb-1">No Activity Yet</p>
                  <p className="text-sm text-muted-foreground">User actions will appear here as they use the system</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {activityLogs
                  .filter(log => 
                    !logSearchQuery ||
                    (log.user_name || '').toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                    (log.user_email || '').toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                    (log.action_type || '').toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                    (log.module || '').toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                    (log.details || '').toLowerCase().includes(logSearchQuery.toLowerCase())
                  )
                  .map((log: any, idx: number) => {
                    const getActionIcon = () => {
                      if (log.action_type?.includes('login')) return <LogIn className="h-4 w-4" />;
                      if (log.action_type?.includes('logout')) return <LogOut className="h-4 w-4" />;
                      if (log.action_type?.includes('save') || log.action_type?.includes('add') || log.action_type?.includes('create')) return <Plus className="h-4 w-4" />;
                      if (log.action_type?.includes('delete') || log.action_type?.includes('remove')) return <Trash2 className="h-4 w-4" />;
                      if (log.action_type?.includes('edit') || log.action_type?.includes('update')) return <Edit className="h-4 w-4" />;
                      return <Settings className="h-4 w-4" />;
                    };

                    const getActionColor = () => {
                      if (log.action_type?.includes('login')) return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
                      if (log.action_type?.includes('logout')) return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
                      if (log.action_type?.includes('delete') || log.action_type?.includes('remove')) return 'bg-red-500/15 text-red-400 border-red-500/30';
                      if (log.action_type?.includes('save') || log.action_type?.includes('add')) return 'bg-primary/15 text-primary border-primary/30';
                      return 'bg-secondary text-muted-foreground border-border/30';
                    };

                    return (
                      <motion.div key={log.id || idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.02 }}>
                        <Card className="glass-card border-border/30 hover:border-primary/20 transition-all">
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-lg border shrink-0 ${getActionColor()}`}>
                                {getActionIcon()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <span className="font-semibold text-foreground text-sm">
                                    {log.user_name || 'Unknown'}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    ({log.user_email || ''})
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <Badge variant="outline" className={`text-xs ${getActionColor()}`}>
                                    {log.action_type}
                                  </Badge>
                                  {log.module && (
                                    <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                                      {log.module}
                                    </Badge>
                                  )}
                                </div>
                                {log.details && (
                                  <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                                )}
                              </div>
                              <div className="text-right shrink-0 flex flex-col items-end gap-2">
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  {new Date(log.created_at).toLocaleDateString()}
                                </div>
                                <p className="text-xs text-muted-foreground/70 mt-0.5">
                                  {new Date(log.created_at).toLocaleTimeString()}
                                </p>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteLogId(log.id)}
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <AccessSettingsCard />
            <ModuleAccessCard />
          </TabsContent>

        </Tabs>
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
                  <SelectItem value="student">Student</SelectItem>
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

      {/* Delete Activity Log Confirmation */}
      <AlertDialog open={!!deleteLogId} onOpenChange={() => setDeleteLogId(null)}>
        <AlertDialogContent className="glass-card-premium border-destructive/30 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-[hsl(var(--warning))] to-accent" />
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" /> Delete this log?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This activity history entry will be permanently removed. Please confirm before deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteActivityLog}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear Activity Logs Confirmation */}
      <AlertDialog open={isClearLogsOpen} onOpenChange={setIsClearLogsOpen}>
        <AlertDialogContent className="glass-card-premium border-destructive/30 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-[hsl(var(--warning))] to-accent" />
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" /> Clear all log history?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete every activity history record. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearActivityLogs}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm Clear'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Fingerprint Management Dialog */}
      <Dialog open={isFingerprintManageDialogOpen} onOpenChange={setIsFingerprintManageDialogOpen}>
        <DialogContent className="glass-card-premium border-border/50 max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10">
                <Hand className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-foreground">Touch Fingerprints</DialogTitle>
                <DialogDescription>
                  {selectedUser?.email}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {userFingerprints.length === 0 ? (
              <div className="text-center py-6">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center mb-4"
                >
                  <Fingerprint className="h-10 w-10 text-primary" />
                </motion.div>
                <p className="text-muted-foreground mb-4">
                  No fingerprints registered yet
                </p>
                <Button
                  onClick={() => selectedUser && handleAddFingerprint(selectedUser)}
                  className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Touch Fingerprint
                </Button>
              </div>
            ) : (
              <>
                {userFingerprints.map((fp, index) => (
                  <motion.div
                    key={fp.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="bg-secondary/30 border-border/50">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                              <Fingerprint className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-foreground text-sm">
                                {fp.device_name || 'Touch Fingerprint'}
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
                  </motion.div>
                ))}
                <Button
                  onClick={() => selectedUser && handleAddFingerprint(selectedUser)}
                  variant="outline"
                  className="w-full border-dashed"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Another Fingerprint
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Touch Fingerprint Registration Dialog */}
      {selectedUser && (
        <TouchFingerprintRegisterDialog
          open={isFingerprintDialogOpen}
          onOpenChange={setIsFingerprintDialogOpen}
          userId={selectedUser.id}
          userName={selectedUser.fullName}
          onSuccess={() => {
            fetchUsers();
            setIsFingerprintDialogOpen(false);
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
