import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, Loader2, CheckCircle2, XCircle, Hand, Shield, Smartphone } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useWebAuthn } from '@/hooks/useWebAuthn';
import { cn } from '@/lib/utils';

interface FingerprintRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName: string;
  userEmail: string;
  onSuccess: () => void;
}

export const FingerprintRegistrationDialog = ({
  open,
  onOpenChange,
  userId,
  userName,
  userEmail,
  onSuccess,
}: FingerprintRegistrationDialogProps) => {
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const { registerCredential, isLoading, error, isSupported } = useWebAuthn();

  const handleRegister = async () => {
    setStatus('scanning');
    
    const success = await registerCredential(userId, userName, userEmail);
    
    if (success) {
      setStatus('success');
      setTimeout(() => {
        onSuccess();
        onOpenChange(false);
        setStatus('idle');
      }, 2000);
    } else {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  const getStatusContent = () => {
    switch (status) {
      case 'scanning':
        return {
          icon: <Loader2 className="h-16 w-16 text-primary animate-spin" />,
          title: 'Scanning Fingerprint...',
          description: 'Place your finger on the sensor to register',
        };
      case 'success':
        return {
          icon: <CheckCircle2 className="h-16 w-16 text-emerald-500" />,
          title: 'Fingerprint Registered!',
          description: 'You can now use fingerprint to log in',
        };
      case 'error':
        return {
          icon: <XCircle className="h-16 w-16 text-destructive" />,
          title: 'Registration Failed',
          description: error || 'Please try again',
        };
      default:
        return {
          icon: <Fingerprint className="h-16 w-16 text-primary" />,
          title: 'Register Fingerprint',
          description: 'Add your fingerprint for secure, quick login',
        };
    }
  };

  const content = getStatusContent();

  if (!isSupported) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
          <DialogHeader className="text-center">
            <DialogTitle className="text-xl font-bold text-foreground">
              Fingerprint Not Supported
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Your device doesn't support fingerprint authentication.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-6 py-8">
            <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
              <Smartphone className="h-12 w-12 text-destructive" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Fingerprint authentication requires a device with biometric capabilities (Windows Hello, Touch ID, or similar).
            </p>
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
            Fingerprint Registration
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Register for {userEmail}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-8">
          {/* Animated Scanner Area */}
          <motion.div
            className={cn(
              "relative w-36 h-36 rounded-full flex items-center justify-center",
              "bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20",
              status === 'scanning' && "animate-pulse"
            )}
          >
            {/* Ripple effects for scanning */}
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
                        delay: i * 0.6,
                      }}
                    />
                  ))}
                </>
              )}
            </AnimatePresence>

            <motion.div
              key={status}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              {content.icon}
            </motion.div>
          </motion.div>

          {/* Status Text */}
          <div className="text-center space-y-1">
            <motion.h3
              key={content.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-semibold text-lg text-foreground"
            >
              {content.title}
            </motion.h3>
            <motion.p
              key={content.description}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                "text-sm",
                status === 'error' ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {content.description}
            </motion.p>
          </div>

          {/* Instruction Steps */}
          {status === 'idle' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full space-y-3 px-4"
            >
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">1</div>
                <span>Click "Start Registration" below</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">2</div>
                <span>Place your finger on the sensor</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">3</div>
                <span>Hold until registration completes</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {status === 'idle' && (
            <Button
              onClick={handleRegister}
              disabled={isLoading}
              className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold shadow-lg shadow-primary/25"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Hand className="h-5 w-5 mr-2" />
                  Start Registration
                </>
              )}
            </Button>
          )}

          {status === 'error' && (
            <Button
              onClick={handleRegister}
              variant="outline"
              className="w-full h-12 border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Fingerprint className="h-5 w-5 mr-2" />
              Try Again
            </Button>
          )}

          {status !== 'success' && status !== 'scanning' && (
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="w-full text-muted-foreground"
            >
              Cancel
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
