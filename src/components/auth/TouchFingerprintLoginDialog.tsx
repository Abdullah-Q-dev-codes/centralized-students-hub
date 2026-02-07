import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, Shield, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TouchFingerprintScanner } from './TouchFingerprintScanner';
import { useTouchFingerprint, TouchData } from '@/hooks/useTouchFingerprint';

interface TouchFingerprintLoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (result: { userId: string; email: string }) => void;
}

export const TouchFingerprintLoginDialog = ({
  open,
  onOpenChange,
  onSuccess,
}: TouchFingerprintLoginDialogProps) => {
  const [status, setStatus] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const { authenticateByFingerprint, error } = useTouchFingerprint();

  const handleCapture = async (touchData: TouchData[]) => {
    setStatus('processing');
    
    const result = await authenticateByFingerprint(touchData);
    
    if (result) {
      setStatus('success');
      setTimeout(() => {
        onSuccess(result);
        onOpenChange(false);
        setStatus('idle');
      }, 1500);
    } else {
      setStatus('error');
      setErrorMessage(error || 'Fingerprint not recognized');
      setTimeout(() => setStatus('scanning'), 2000);
    }
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setStatus('idle');
      setErrorMessage('');
    }
    onOpenChange(newOpen);
  };

  // Auto-start scanning when dialog opens
  const dialogOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setStatus('scanning');
    }
    handleClose(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={dialogOpenChange}>
      <DialogContent className="sm:max-w-md glass-card-premium border-border/50 overflow-hidden">
        {/* Background Decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/10 rounded-full blur-3xl" />
        </div>

        <DialogHeader className="relative z-10 text-center">
          <div className="mx-auto mb-2 p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/10 w-fit">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <DialogTitle className="text-2xl font-bold gradient-text">
            Fingerprint Login
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Touch the scanner to authenticate instantly
          </DialogDescription>
        </DialogHeader>

        <div className="relative z-10 py-6">
          <AnimatePresence mode="wait">
            {(status === 'idle' || status === 'scanning') && (
              <motion.div
                key="scanning"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center gap-6"
              >
                <TouchFingerprintScanner
                  onCapture={handleCapture}
                  isScanning={status === 'scanning'}
                  status={status === 'scanning' ? 'scanning' : 'idle'}
                  size="lg"
                />
              </motion.div>
            )}

            {status === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center gap-6 py-8"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                  className="p-4 rounded-full bg-primary/10"
                >
                  <Loader2 className="h-16 w-16 text-primary" />
                </motion.div>
                <p className="text-foreground font-medium">Verifying fingerprint...</p>
              </motion.div>
            )}

            {status === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-6 py-8"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.2, 1] }}
                  transition={{ duration: 0.5 }}
                  className="p-6 rounded-full bg-emerald-500/20"
                >
                  <CheckCircle2 className="h-16 w-16 text-emerald-500" />
                </motion.div>
                <div className="text-center">
                  <p className="text-xl font-bold text-foreground">Welcome Back!</p>
                  <p className="text-muted-foreground">Authentication successful</p>
                </div>
              </motion.div>
            )}

            {status === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-6 py-8"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="p-6 rounded-full bg-destructive/20"
                >
                  <XCircle className="h-16 w-16 text-destructive" />
                </motion.div>
                <div className="text-center">
                  <p className="text-lg font-bold text-foreground">Not Recognized</p>
                  <p className="text-sm text-muted-foreground">{errorMessage}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
};
