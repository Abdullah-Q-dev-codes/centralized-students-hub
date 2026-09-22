import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  GraduationCap, Mail, Lock, Eye, EyeOff, Fingerprint, 
  Loader2, Shield, ArrowRight, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { TouchFingerprintScanner } from "@/components/auth/TouchFingerprintScanner";
import { useTouchFingerprint, TouchData } from "@/hooks/useTouchFingerprint";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signIn, user, loading: authLoading } = useAuth();
  const { authenticateByFingerprint, isLoading: fingerprintLoading, error: fingerprintError } = useTouchFingerprint();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState<'password' | 'fingerprint'>('password');
  const [fingerprintStatus, setFingerprintStatus] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [fingerprintMessage, setFingerprintMessage] = useState('');

  useEffect(() => {
    if (user && !authLoading) navigate('/');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (authMethod === 'fingerprint') {
      setFingerprintStatus('scanning');
      setFingerprintMessage('');
    } else {
      setFingerprintStatus('idle');
    }
  }, [authMethod]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({ title: "Missing Information", description: "Please enter both email and password.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await signIn(email, password);
      if (error) {
        toast({ title: "Login Failed", description: error.message || "Invalid credentials.", variant: "destructive" });
      } else {
        // Enforce access toggle: if students_login_enabled is OFF, only admins may log in
        const { data: { user: loggedUser } } = await supabase.auth.getUser();
        if (loggedUser) {
          const [{ data: settings }, { data: roleRow }] = await Promise.all([
            supabase.from('app_settings').select('students_login_enabled').eq('id', true).maybeSingle(),
            supabase.from('user_roles').select('role').eq('user_id', loggedUser.id).maybeSingle(),
          ]);
          const isAdmin = roleRow?.role === 'admin';
          if (settings && settings.students_login_enabled === false && !isAdmin) {
            await supabase.auth.signOut();
            toast({ title: "Access Denied", description: "Student access has been disabled by the administrator.", variant: "destructive" });
            setIsLoading(false);
            return;
          }
          await supabase.from('activity_logs').insert({
            user_id: loggedUser.id,
            user_email: loggedUser.email || email,
            action_type: 'login',
            module: 'Auth',
            details: 'Password login',
          });
        }
        toast({ title: "Welcome back!", description: "You have successfully logged in." });
        navigate('/');
      }
    } catch {
      toast({ title: "Error", description: "An unexpected error occurred.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFingerprintCapture = async (touchData: TouchData[]) => {
    if (!email) {
      setFingerprintStatus('error');
      setFingerprintMessage('Please enter your email above first');
      setTimeout(() => setFingerprintStatus('scanning'), 2000);
      return;
    }
    setFingerprintStatus('processing');
    setFingerprintMessage('Verifying fingerprint...');
    const result = await authenticateByFingerprint(touchData, email);
    if (result) {
      setFingerprintStatus('success');
      setFingerprintMessage('Authentication successful!');
      toast({ title: "Welcome Back!", description: `Logged in as ${result.email}` });
      setTimeout(() => navigate('/'), 1200);
    } else {
      setFingerprintStatus('error');
      setFingerprintMessage(fingerprintError || 'Fingerprint not recognized. Try again.');
      setTimeout(() => { setFingerprintStatus('scanning'); setFingerprintMessage('Touch the scanner to try again'); }, 2000);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background relative overflow-hidden aurora-bg noise-overlay">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-[420px] h-[420px] bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute top-1/3 -right-24 w-[380px] h-[380px] bg-accent/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
        <div className="absolute -bottom-24 left-1/4 w-[460px] h-[460px] bg-[hsl(var(--warning))]/15 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] bg-[hsl(var(--gold))]/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '3s' }} />
        <div className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: 'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 75%)',
          }}
        />
      </div>

      {/* Login Card */}
      <div className="relative w-full max-w-md sm:max-w-lg animate-fade-in">
        {/* Outer conic glow */}
        <div className="absolute -inset-[1.5px] rounded-[26px] opacity-60 blur-[2px] conic-ring" />
        <div className="relative glass-card-premium rounded-[24px] p-7 sm:p-10 shadow-2xl border border-white/10 overflow-hidden">
          {/* Inner top shimmer line */}
          <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4 relative">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary via-[hsl(var(--gold))] to-accent blur-xl opacity-60 animate-pulse-slow" />
              <div className="relative p-4 rounded-2xl bg-gradient-to-br from-primary via-primary/85 to-accent shadow-2xl shadow-primary/40 animate-float">
                <GraduationCap className="h-10 w-10 text-primary-foreground" />
                <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[hsl(var(--gold))] shadow-lg shadow-[hsl(var(--gold))]/60 animate-pulse" />
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold gradient-text-rainbow mb-1.5 tracking-tight">
              EduTrack<span className="sr-only"> — Student Management System</span>
            </h1>
            <p className="text-muted-foreground text-sm flex items-center justify-center gap-2">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-primary/40" />
              Student Management System
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-accent/40" />
            </p>
          </div>

          {/* Auth Method Toggle */}
          <div className="relative flex gap-1 mb-6 p-1.5 bg-secondary/40 backdrop-blur rounded-2xl border border-white/5">
            <button type="button" onClick={() => setAuthMethod('password')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all duration-300 ${
                authMethod === 'password'
                  ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/30 scale-[1.02]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              <Lock className="h-4 w-4" /> Password
            </button>
            <button type="button" onClick={() => setAuthMethod('fingerprint')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all duration-300 ${
                authMethod === 'fingerprint'
                  ? 'bg-gradient-to-r from-accent to-accent/80 text-accent-foreground shadow-lg shadow-accent/30 scale-[1.02]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              <Fingerprint className="h-4 w-4" /> Fingerprint
            </button>
          </div>

          {authMethod === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4 animate-fade-in">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" /> Email
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-primary/40 via-accent/40 to-[hsl(var(--gold))]/40 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity" />
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="relative h-12 bg-secondary/60 border-border/40 focus:border-primary/60 rounded-xl"
                    style={{ fontSize: '16px' }}
                    disabled={isLoading} autoComplete="email" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-primary" /> Password
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-primary/40 via-accent/40 to-[hsl(var(--gold))]/40 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity" />
                  <Input id="password" type={showPassword ? "text" : "password"} value={password}
                    onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password"
                    className="relative h-12 bg-secondary/60 border-border/40 focus:border-primary/60 rounded-xl pr-11"
                    style={{ fontSize: '16px' }}
                    disabled={isLoading} autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-primary transition-colors z-10">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={isLoading}
                className="btn-premium w-full h-12 text-base text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-shadow group">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" /></>}
              </Button>
            </form>
          ) : (
            <div className="py-2 animate-fade-in">
              <div className="text-center space-y-1 mb-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-primary/15 to-accent/15 border border-primary/20 text-primary text-xs font-medium">
                  <Zap className="h-3 w-3" /> Fingerprint Access
                </div>
                <p className="text-sm text-muted-foreground">Enter email, then scan fingerprint</p>
              </div>

              <div className="space-y-1.5 mb-5">
                <Label htmlFor="fp-email" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-accent" /> Email
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-px rounded-xl bg-gradient-to-r from-accent/40 via-primary/40 to-[hsl(var(--gold))]/40 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity" />
                  <Input id="fp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="relative h-12 bg-secondary/60 border-border/40 focus:border-accent/60 rounded-xl"
                    style={{ fontSize: '16px' }}
                    autoComplete="email" />
                </div>
              </div>

              <TouchFingerprintScanner
                onCapture={handleFingerprintCapture}
                isScanning={fingerprintStatus === 'scanning'}
                status={
                  fingerprintStatus === 'processing' ? 'scanning' :
                  fingerprintStatus === 'success' ? 'success' :
                  fingerprintStatus === 'error' ? 'error' :
                  fingerprintStatus === 'scanning' ? 'scanning' : 'idle'
                }
                size="lg"
                statusMessage={fingerprintMessage}
              />

              {fingerprintStatus === 'success' && (
                <div className="text-center mt-4">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
                    <Loader2 className="h-4 w-4 animate-spin" /> Redirecting...
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Security Badge */}
          <div className="mt-7 pt-5 border-t border-white/5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-[hsl(var(--gold))]" />
            <span>Secured with touch pattern authentication</span>
          </div>
        </div>

        {/* Footer micro-text */}
        <p className="text-center text-[11px] text-muted-foreground/60 mt-5 tracking-wide uppercase">
          © EduTrack · Crafted with precision
        </p>
      </div>
    </div>
  );
};

export default Login;
