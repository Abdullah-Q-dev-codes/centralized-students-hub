import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, Loader2, Mail, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SecurePINInput } from './SecurePINInput';
import { useSecurePIN } from '@/hooks/useSecurePIN';

interface PINAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (result: { userId: string; email: string }) => void;
}

export const PINAuthDialog = ({ open, onOpenChange, onSuccess }: PINAuthDialogProps) => {
  const { authenticateWithPIN, isLoading, error } = useSecurePIN();
  const [step, setStep] = useState<'email' | 'pin'>('email');
  const [email, setEmail] = useState('');
  const [pin, setPIN] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep('email');
      setEmail('');
      setPIN('');
      setLocalError(null);
      setSuccess(false);
    }
  }, [open]);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setLocalError('Please enter a valid email');
      return;
    }
    setLocalError(null);
    setStep('pin');
  };

  const handlePINSubmit = async () => {
    if (pin.length < 4) {
      setLocalError('Please enter your complete PIN');
      return;
    }

    setLocalError(null);
    const result = await authenticateWithPIN(email, pin);
    
    if (result) {
      setSuccess(true);
      setTimeout(() => {
        onSuccess(result);
        onOpenChange(false);
      }, 1000);
    } else {
      setLocalError(error || 'Authentication failed');
      setPIN('');
    }
  };

  useEffect(() => {
    if (pin.length >= 6 && step === 'pin' && !isLoading) {
      handlePINSubmit();
    }
  }, [pin]);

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
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30">
              {success ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500 }}
                >
                  <CheckCircle2 className="h-10 w-10 text-primary-foreground" />
                </motion.div>
              ) : (
                <KeyRound className="h-10 w-10 text-primary-foreground" />
              )}
            </div>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-2 rounded-3xl border-2 border-dashed border-primary/20"
            />
          </motion.div>
          
          <DialogTitle className="text-2xl font-bold gradient-text text-center flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            Secure PIN Login
            <Sparkles className="h-5 w-5 text-accent" />
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-center">
            {step === 'email' 
              ? 'Enter your email to continue with PIN authentication' 
              : 'Enter your 6-digit secure PIN'}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="relative z-10 text-center py-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.2, 1] }}
                transition={{ duration: 0.5 }}
                className="text-primary text-xl font-semibold"
              >
                Authentication Successful!
              </motion.div>
              <p className="text-muted-foreground mt-2">Redirecting...</p>
            </motion.div>
          ) : step === 'email' ? (
            <motion.form
              key="email"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onSubmit={handleEmailSubmit}
              className="relative z-10 space-y-6 mt-4"
            >
              <div className="space-y-2">
                <Label htmlFor="pin-email" className="text-foreground font-medium">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="pin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="pl-10 h-12 bg-secondary/50 border-border focus:border-primary"
                    style={{ fontSize: '16px' }}
                    autoFocus
                  />
                </div>
              </div>

              {localError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-lg"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {localError}
                </motion.div>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Continue
                </Button>
              </div>
            </motion.form>
          ) : (
            <motion.div
              key="pin"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="relative z-10 space-y-6 mt-4"
            >
              <div className="text-center space-y-1">
                <p className="text-sm text-muted-foreground">Authenticating as</p>
                <p className="font-medium text-foreground">{email}</p>
              </div>

              <SecurePINInput
                length={6}
                value={pin}
                onChange={setPIN}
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
                    setStep('email');
                    setPIN('');
                    setLocalError(null);
                  }}
                  className="flex-1"
                  disabled={isLoading}
                >
                  Back
                </Button>
                <Button
                  onClick={handlePINSubmit}
                  className="flex-1"
                  disabled={isLoading || pin.length < 4}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Verify PIN'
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
