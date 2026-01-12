import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, Loader2, AlertCircle, CheckCircle2, Shield, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SecurePINInput } from './SecurePINInput';
import { useSecurePIN } from '@/hooks/useSecurePIN';
import { useToast } from '@/components/ui/use-toast';

interface PINRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userEmail: string;
  onSuccess: () => void;
}

export const PINRegistrationDialog = ({
  open,
  onOpenChange,
  userId,
  userEmail,
  onSuccess,
}: PINRegistrationDialogProps) => {
  const { registerPIN, isLoading, error } = useSecurePIN();
  const { toast } = useToast();
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [pin, setPIN] = useState('');
  const [confirmPIN, setConfirmPIN] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep('create');
      setPIN('');
      setConfirmPIN('');
      setLocalError(null);
      setSuccess(false);
    }
  }, [open]);

  const handlePINCreate = () => {
    if (pin.length < 6) {
      setLocalError('PIN must be 6 digits');
      return;
    }
    setLocalError(null);
    setStep('confirm');
  };

  const handlePINConfirm = async () => {
    if (confirmPIN !== pin) {
      setLocalError('PINs do not match');
      setConfirmPIN('');
      return;
    }

    const result = await registerPIN(userId, pin);
    
    if (result) {
      setSuccess(true);
      toast({
        title: 'PIN Created Successfully',
        description: 'You can now use your secure PIN to login.',
      });
      setTimeout(() => {
        onSuccess();
        onOpenChange(false);
      }, 1500);
    } else {
      setLocalError(error || 'Failed to create PIN');
    }
  };

  useEffect(() => {
    if (pin.length >= 6 && step === 'create') {
      handlePINCreate();
    }
  }, [pin]);

  useEffect(() => {
    if (confirmPIN.length >= 6 && step === 'confirm' && !isLoading) {
      handlePINConfirm();
    }
  }, [confirmPIN]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-border sm:max-w-md overflow-hidden">
        {/* Decorative background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/10 rounded-full blur-3xl" />
        </div>

        <DialogHeader className="relative z-10">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mx-auto mb-4 relative"
          >
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30">
              {success ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500 }}
                >
                  <CheckCircle2 className="h-10 w-10 text-primary-foreground" />
                </motion.div>
              ) : step === 'confirm' ? (
                <Lock className="h-10 w-10 text-primary-foreground" />
              ) : (
                <KeyRound className="h-10 w-10 text-primary-foreground" />
              )}
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 bg-accent rounded-full flex items-center justify-center">
              <Shield className="h-3 w-3 text-accent-foreground" />
            </div>
          </motion.div>
          
          <DialogTitle className="text-2xl font-bold gradient-text text-center">
            {success ? 'PIN Created!' : step === 'create' ? 'Create Secure PIN' : 'Confirm Your PIN'}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-center">
            {step === 'create' 
              ? 'Create a 6-digit PIN for secure authentication' 
              : 'Enter your PIN again to confirm'}
          </DialogDescription>
        </DialogHeader>

        <div className="relative z-10 text-center mb-2">
          <p className="text-sm text-muted-foreground">Creating PIN for</p>
          <p className="font-medium text-foreground">{userEmail}</p>
        </div>

        {/* Progress indicators */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`w-2 h-2 rounded-full transition-colors ${step === 'create' || step === 'confirm' || success ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`w-8 h-0.5 transition-colors ${step === 'confirm' || success ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`w-2 h-2 rounded-full transition-colors ${step === 'confirm' || success ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`w-8 h-0.5 transition-colors ${success ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`w-2 h-2 rounded-full transition-colors ${success ? 'bg-primary' : 'bg-muted'}`} />
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative z-10 text-center py-4"
            >
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <div className="text-primary text-lg font-semibold">PIN Created Successfully!</div>
                <p className="text-sm text-muted-foreground">
                  You can now use this PIN to login securely.
                </p>
              </motion.div>
            </motion.div>
          ) : step === 'create' ? (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="relative z-10 space-y-6"
            >
              <SecurePINInput
                length={6}
                value={pin}
                onChange={setPIN}
                disabled={isLoading}
                error={!!localError}
              />

              {localError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-center gap-2 text-sm text-destructive"
                >
                  <AlertCircle className="h-4 w-4" />
                  {localError}
                </motion.div>
              )}

              <div className="text-center text-sm text-muted-foreground">
                <p>Choose a memorable 6-digit PIN</p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handlePINCreate}
                  className="flex-1"
                  disabled={pin.length < 6}
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="relative z-10 space-y-6"
            >
              <SecurePINInput
                length={6}
                value={confirmPIN}
                onChange={setConfirmPIN}
                disabled={isLoading}
                error={!!localError}
              />

              {(localError || error) && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-center gap-2 text-sm text-destructive"
                >
                  <AlertCircle className="h-4 w-4" />
                  {localError || error}
                </motion.div>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setStep('create');
                    setPIN('');
                    setConfirmPIN('');
                    setLocalError(null);
                  }}
                  className="flex-1"
                  disabled={isLoading}
                >
                  Back
                </Button>
                <Button
                  onClick={handlePINConfirm}
                  className="flex-1"
                  disabled={isLoading || confirmPIN.length < 6}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Create PIN'
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
