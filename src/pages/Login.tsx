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
        // Log login activity
        const { data: { user: loggedUser } } = await supabase.auth.getUser();
        if (loggedUser) {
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
    <div className="min-h-screen flex items-center justify-center p-4 bg-background relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/6 rounded-full blur-3xl" />
        <div className="absolute inset-0 opacity-[0.02]" 
          style={{ 
            backgroundImage: 'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
            backgroundSize: '60px 60px'
          }} 
        />
      </div>

      {/* Login Card */}
      <div className="relative w-full max-w-md sm:max-w-lg">
        <div className="glass-card-premium rounded-3xl p-7 sm:p-10 shadow-2xl border border-border/20">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4">
              <div className="relative p-4 rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-accent shadow-lg shadow-primary/30">
                <GraduationCap className="h-10 w-10 text-primary-foreground" />
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text mb-1">EduTrack</h1>
            <p className="text-muted-foreground text-sm">Student Management System</p>
          </div>

          {/* Auth Method Toggle */}
          <div className="flex gap-2 mb-6 p-1.5 bg-secondary/50 rounded-2xl">
            <button type="button" onClick={() => setAuthMethod('password')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all ${
                authMethod === 'password'
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              <Lock className="h-4 w-4" /> Password
            </button>
            <button type="button" onClick={() => setAuthMethod('fingerprint')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm sm:text-base font-medium transition-all ${
                authMethod === 'fingerprint'
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              <Fingerprint className="h-4 w-4" /> Fingerprint
            </button>
          </div>

          {authMethod === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" /> Email
                </Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl"
                  style={{ fontSize: '16px' }}
                  disabled={isLoading} autoComplete="email" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-primary" /> Password
                </Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} value={password}
                    onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password"
                    className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl pr-11"
                    style={{ fontSize: '16px' }}
                    disabled={isLoading} autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={isLoading}
                className="w-full h-12 text-base bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4 ml-2" /></>}
              </Button>
            </form>
          ) : (
            <div className="py-2">
              <div className="text-center space-y-1 mb-4">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                  <Zap className="h-3 w-3" /> Fingerprint Access
                </div>
                <p className="text-sm text-muted-foreground">Enter email, then scan fingerprint</p>
              </div>

              <div className="space-y-1.5 mb-5">
                <Label htmlFor="fp-email" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" /> Email
                </Label>
                <Input id="fp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl"
                  style={{ fontSize: '16px' }}
                  autoComplete="email" />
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
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-400 text-sm font-medium">
                    <Loader2 className="h-4 w-4 animate-spin" /> Redirecting...
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Security Badge */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-primary/60" />
            <span>Secured with touch pattern authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
