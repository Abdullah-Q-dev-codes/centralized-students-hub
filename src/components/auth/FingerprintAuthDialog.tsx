import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, Loader2, CheckCircle2, XCircle, Smartphone, Shield } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useWebAuthn } from '@/hooks/useWebAuthn';
import { cn } from '@/lib/utils';

interface FingerprintAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (userId: string) => void;
}

export const FingerprintAuthDialog = ({
  open,
  onOpenChange,
  onSuccess,
}: FingerprintAuthDialogProps) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [pulseActive, setPulseActive] = useState(false);
  const { authenticate, isLoading, error, isSupported } = useWebAuthn();

  useEffect(() => {
    if (open) {
      setStatus('idle');
      setPulseActive(true);
    } else {
      setPulseActive(false);
    }
  }, [open]);

  // Auto-start scanning when dialog opens and email is provided
  useEffect(() => {
    if (open && email && status === 'idle') {
      // Give user a moment to see the dialog
      const timer = setTimeout(() => {
        handleAuthenticate();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [open, email]);

  const handleAuthenticate = async () => {
    if (!email.trim()) return;

    setStatus('scanning');
    
    const result = await authenticate(email);
    
    if (result) {
      setStatus('success');
      setTimeout(() => {
        onSuccess(result.userId);
        onOpenChange(false);
      }, 1500);
    } else {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  const handleStartScan = () => {
    if (email.trim()) {
      handleAuthenticate();
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'scanning':
        return (
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: [0.8, 1, 0.8] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <Loader2 className="h-20 w-20 text-primary animate-spin" />
          </motion.div>
        );
      case 'success':
        return (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <CheckCircle2 className="h-20 w-20 text-emerald-500" />
          </motion.div>
        );
      case 'error':
        return (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <XCircle className="h-20 w-20 text-destructive" />
          </motion.div>
        );
      default:
        return (
          <motion.div
            animate={pulseActive ? { scale: [1, 1.05, 1] } : {}}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <Fingerprint className="h-20 w-20 text-primary" />
          </motion.div>
        );
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'scanning':
        return 'Place your finger on the sensor...';
      case 'success':
        return 'Authentication successful!';
      case 'error':
        return error || 'Authentication failed. Try again.';
      default:
        return 'Ready to authenticate';
    }
  };

  if (!isSupported) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
          <DialogHeader className="text-center">
            <DialogTitle className="text-xl font-bold text-foreground">
              Fingerprint Not Supported
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Your device doesn't support fingerprint authentication. Please use password login.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-6 py-8">
            <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
              <Smartphone className="h-12 w-12 text-destructive" />
            </div>
          </div>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full">
            Close
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-2 p-2 rounded-xl bg-primary/10 w-fit">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            Fingerprint Authentication
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Use your device's biometric sensor to log in securely
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Email Input */}
          <div className="space-y-2">
            <Label htmlFor="fingerprint-email" className="text-sm font-medium text-foreground">
              Email Address
            </Label>
            <Input
              id="fingerprint-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="h-12 bg-secondary/50 border-border/50 focus:border-primary/50"
              style={{ fontSize: '16px' }}
              disabled={status === 'scanning'}
            />
          </div>

          {/* Fingerprint Scanner Area */}
          <div className="flex flex-col items-center gap-4">
            <motion.div
              className={cn(
                "relative w-40 h-40 rounded-full flex items-center justify-center",
                "bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20",
                status === 'scanning' && "animate-pulse"
              )}
            >
              {/* Ripple effect */}
              <AnimatePresence>
                {status === 'scanning' && (
                  <>
                    {[...Array(3)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute inset-0 rounded-full border-2 border-primary/30"
                        initial={{ scale: 0.8, opacity: 0.8 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{
                          repeat: Infinity,
                          duration: 2,
                          delay: i * 0.5,
                        }}
                      />
                    ))}
                  </>
                )}
              </AnimatePresence>

              {/* Status Icon */}
              {getStatusIcon()}
            </motion.div>

            {/* Status Text */}
            <motion.p
              key={status}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "text-center font-medium",
                status === 'success' && "text-emerald-500",
                status === 'error' && "text-destructive",
                (status === 'idle' || status === 'scanning') && "text-muted-foreground"
              )}
            >
              {getStatusText()}
            </motion.p>
          </div>

          {/* Action Button */}
          {status === 'idle' && (
            <Button
              onClick={handleStartScan}
              disabled={!email.trim() || isLoading}
              className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold shadow-lg shadow-primary/25"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Fingerprint className="h-5 w-5 mr-2" />
                  Start Fingerprint Scan
                </>
              )}
            </Button>
          )}

          {status === 'error' && (
            <Button
              onClick={handleStartScan}
              variant="outline"
              className="w-full h-12 border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Fingerprint className="h-5 w-5 mr-2" />
              Try Again
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
