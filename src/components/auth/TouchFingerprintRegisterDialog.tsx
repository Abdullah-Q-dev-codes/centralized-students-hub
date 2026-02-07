import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, Shield, CheckCircle2, XCircle, Loader2, Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TouchFingerprintScanner } from './TouchFingerprintScanner';
import { useTouchFingerprint, TouchData } from '@/hooks/useTouchFingerprint';
import { cn } from '@/lib/utils';

interface TouchFingerprintRegisterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName: string;
  onSuccess: () => void;
}

export const TouchFingerprintRegisterDialog = ({
  open,
  onOpenChange,
  userId,
  userName,
  onSuccess,
}: TouchFingerprintRegisterDialogProps) => {
  const [step, setStep] = useState<'intro' | 'scan1' | 'scan2' | 'scan3' | 'processing' | 'success' | 'error'>('intro');
  const [scans, setScans] = useState<TouchData[][]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const { registerFingerprint, isLoading, error } = useTouchFingerprint();

  useEffect(() => {
    if (!open) {
      setStep('intro');
      setScans([]);
      setErrorMessage('');
    }
  }, [open]);

  const handleStartRegistration = () => {
    setStep('scan1');
    setScans([]);
  };

  const handleCapture = async (touchData: TouchData[]) => {
    const newScans = [...scans, touchData];
    setScans(newScans);

    if (step === 'scan1') {
      setStep('scan2');
    } else if (step === 'scan2') {
      setStep('scan3');
    } else if (step === 'scan3') {
      setStep('processing');
      
      const combinedData = newScans.flat();
      
      const success = await registerFingerprint(userId, combinedData, `${userName}'s Fingerprint`);
      
      if (success) {
        setStep('success');
        setTimeout(() => {
          onSuccess();
          onOpenChange(false);
        }, 2000);
      } else {
        setStep('error');
        setErrorMessage(error || 'Failed to register fingerprint');
      }
    }
  };

  const getScanNumber = () => {
    if (step === 'scan1') return 1;
    if (step === 'scan2') return 2;
    if (step === 'scan3') return 3;
    return 0;
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen && step !== 'processing') {
      setStep('intro');
      setScans([]);
      setErrorMessage('');
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg glass-card-premium border-border/50 overflow-hidden">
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
            Register Fingerprint
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Add touch fingerprint for <span className="text-foreground font-medium">{userName}</span>
          </DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        {(step === 'scan1' || step === 'scan2' || step === 'scan3') && (
          <div className="relative z-10 flex items-center justify-center gap-2 mb-4">
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex items-center">
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300",
                    getScanNumber() >= num
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {scans.length >= num ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    num
                  )}
                </div>
                {num < 3 && (
                  <div
                    className={cn(
                      "w-10 h-1 rounded transition-colors",
                      scans.length >= num ? 'bg-primary' : 'bg-secondary'
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <div className="relative z-10 py-4">
          <AnimatePresence mode="wait">
            {step === 'intro' && (
              <motion.div
                key="intro"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Fingerprint Icon */}
                <div className="flex justify-center">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="relative w-32 h-32 rounded-full bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20 flex items-center justify-center"
                  >
                    <Fingerprint className="h-16 w-16 text-primary" />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-dashed border-primary/30"
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
                    />
                  </motion.div>
                </div>

                {/* Instructions */}
                <div className="space-y-3 px-4">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 border border-border/50">
                    <Info className="h-5 w-5 text-primary mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-foreground">How it works</p>
                      <p className="text-muted-foreground">
                        Touch the fingerprint scanner 3 times to create your unique pattern.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { num: 1, text: 'Touch & Hold' },
                      { num: 2, text: 'Move Finger' },
                      { num: 3, text: 'Repeat 3x' },
                    ].map((item) => (
                      <div key={item.num} className="p-3 rounded-lg bg-secondary/30">
                        <div className="w-8 h-8 mx-auto mb-2 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                          {item.num}
                        </div>
                        <p className="text-xs text-muted-foreground">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleStartRegistration}
                  className="w-full h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold shadow-lg shadow-primary/25"
                >
                  <Fingerprint className="h-5 w-5 mr-2" />
                  Start Registration
                </Button>
              </motion.div>
            )}

            {(step === 'scan1' || step === 'scan2' || step === 'scan3') && (
              <motion.div
                key={step}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center gap-4"
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
                  <Fingerprint className="h-4 w-4" />
                  Scan {getScanNumber()} of 3
                </div>

                <TouchFingerprintScanner
                  onCapture={handleCapture}
                  isScanning={true}
                  status="scanning"
                  size="lg"
                />

                <p className="text-sm text-muted-foreground text-center max-w-xs">
                  Touch and hold the fingerprint, then move your finger slowly
                </p>
              </motion.div>
            )}

            {step === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-6 py-8"
              >
                <motion.div
                  className="relative w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                >
                  <Loader2 className="h-12 w-12 text-primary" />
                </motion.div>
                <div className="text-center">
                  <p className="text-lg font-semibold text-foreground">Creating Fingerprint</p>
                  <p className="text-sm text-muted-foreground">Please wait...</p>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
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
                  <p className="text-xl font-bold text-foreground">Success!</p>
                  <p className="text-muted-foreground">Fingerprint registered successfully</p>
                </div>
              </motion.div>
            )}

            {step === 'error' && (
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
                  <p className="text-lg font-bold text-foreground">Registration Failed</p>
                  <p className="text-sm text-muted-foreground">{errorMessage}</p>
                </div>
                <Button
                  onClick={handleStartRegistration}
                  variant="outline"
                  className="border-destructive/50 text-destructive hover:bg-destructive/10"
                >
                  <Fingerprint className="h-5 w-5 mr-2" />
                  Try Again
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
};
