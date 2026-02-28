import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  GraduationCap, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Fingerprint, 
  Loader2,
  Sparkles,
  Shield,
  ArrowRight,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { TouchFingerprintScanner } from "@/components/auth/TouchFingerprintScanner";
import { useTouchFingerprint, TouchData } from "@/hooks/useTouchFingerprint";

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

  // Redirect if already logged in
  useEffect(() => {
    if (user && !authLoading) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  // Auto-activate scanning when fingerprint mode is selected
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
      toast({
        title: "Missing Information",
        description: "Please enter both email and password.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const { error } = await signIn(email, password);
      
      if (error) {
        toast({
          title: "Login Failed",
          description: error.message || "Invalid credentials. Please try again.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Welcome back!",
          description: "You have successfully logged in.",
        });
        navigate('/');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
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
      
      toast({
        title: "Welcome Back!",
        description: `Logged in as ${result.email}`,
      });

      setTimeout(() => {
        navigate('/');
      }, 1200);
    } else {
      setFingerprintStatus('error');
      setFingerprintMessage(fingerprintError || 'Fingerprint not recognized. Try again.');
      
      setTimeout(() => {
        setFingerprintStatus('scanning');
        setFingerprintMessage('Touch the scanner to try again');
      }, 2000);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-primary/5 rounded-full blur-2xl animate-pulse-slow" />
        </div>
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.03]" 
          style={{ 
            backgroundImage: 'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
            backgroundSize: '60px 60px'
          }} 
        />
      </div>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-full max-w-md"
      >
        <div className="glass-card-premium rounded-3xl p-8 shadow-2xl border border-border/20">
          {/* Logo Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center justify-center mb-4">
              <motion.div
                whileHover={{ scale: 1.05, rotate: 5 }}
                className="relative p-4 rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-accent shadow-lg shadow-primary/30"
              >
                <GraduationCap className="h-10 w-10 text-primary-foreground" />
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full animate-pulse flex items-center justify-center">
                  <Sparkles className="h-2 w-2 text-accent-foreground" />
                </div>
              </motion.div>
            </div>
            <h1 className="text-3xl font-bold gradient-text mb-1">EduTrack</h1>
            <p className="text-muted-foreground text-sm">Student Management System</p>
          </motion.div>

          {/* Auth Method Toggle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex gap-2 mb-6 p-1 bg-secondary/50 rounded-xl"
          >
            <button
              type="button"
              onClick={() => setAuthMethod('password')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                authMethod === 'password'
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Lock className="h-4 w-4" />
              Password
            </button>
            <button
              type="button"
              onClick={() => setAuthMethod('fingerprint')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                authMethod === 'fingerprint'
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Fingerprint className="h-4 w-4" />
              Fingerprint
            </button>
          </motion.div>

          <AnimatePresence mode="wait">
            {authMethod === 'password' ? (
              /* Password Login Form */
              <motion.form
                key="password-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                onSubmit={handlePasswordLogin}
                className="space-y-5"
              >
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl"
                    disabled={isLoading}
                    autoComplete="email"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Lock className="h-4 w-4 text-primary" />
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl pr-12"
                      disabled={isLoading}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>
              </motion.form>
            ) : (
              /* Fingerprint Login - Instant Scanning */
              <motion.div
                key="fingerprint-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="py-4"
              >
                <div className="text-center space-y-1 mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-2">
                    <Zap className="h-3 w-3" />
                    Fingerprint Access
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Verify Your Identity
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Enter your email, then scan your fingerprint
                  </p>
                </div>

                {/* Email input for fingerprint mode */}
                <div className="space-y-2 mb-6">
                  <Label htmlFor="fp-email" className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    Your Email
                  </Label>
                  <Input
                    id="fp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50 rounded-xl"
                    autoComplete="email"
                  />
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
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mt-4"
                  >
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-medium">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Redirecting to dashboard...
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Security Badge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground"
          >
            <Shield className="h-4 w-4 text-primary/60" />
            <span>Secured with touch pattern authentication</span>
          </motion.div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute -top-4 -right-4 w-24 h-24 bg-accent/20 rounded-full blur-2xl" />
        <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-primary/20 rounded-full blur-2xl" />
      </motion.div>
    </div>
  );
};

export default Login;
