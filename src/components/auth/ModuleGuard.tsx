import { ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { LockKeyhole, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useModuleAccess, ModuleKey } from "@/hooks/useModuleAccess";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const ModuleGuard = ({
  module,
  children,
}: {
  module: ModuleKey;
  children: ReactNode;
}) => {
  const { canAccess, isLoading, accessError } = useModuleAccess();
  const [showDialog, setShowDialog] = useState(true);
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="h-12 w-12 rounded-2xl border-2 border-primary/30 border-t-primary animate-spin" />
      </div>
    );
  }

  if (canAccess(module)) return <>{children}</>;
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-[92vw] sm:max-w-md glass-card-premium border-destructive/30 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-[hsl(var(--warning))] to-accent" />
          <DialogHeader className="text-center sm:text-center pt-4">
            <div className="mx-auto mb-4 relative h-20 w-20">
              <div className="absolute inset-0 rounded-full bg-destructive/30 blur-2xl animate-pulse-slow" />
              <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-br from-destructive/25 via-[hsl(var(--warning))]/20 to-accent/20 border border-destructive/30 flex items-center justify-center shadow-2xl shadow-destructive/20">
                <ShieldAlert className="h-10 w-10 text-destructive" />
              </div>
            </div>
            <DialogTitle className="text-2xl font-bold text-foreground">Insufficient Privileges</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground leading-relaxed">
              {accessError
                ? "Your access could not be verified. Please ask an administrator to check your account."
                : `You don't have access to the ${module} module. Please ask an administrator to enable it for your account.`}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4 flex items-start gap-3">
            <LockKeyhole className="h-5 w-5 text-[hsl(var(--gold))] mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              You can continue using the modules that are enabled for your account.
            </p>
          </div>
          <Button onClick={() => navigate('/')} className="btn-premium h-12 rounded-xl text-primary-foreground font-semibold">
            Back to Dashboard
          </Button>
        </DialogContent>
      </Dialog>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card-premium border border-border/50 rounded-3xl p-10 max-w-md text-center relative overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-destructive via-[hsl(var(--warning))] to-destructive" />
        <div className="mx-auto h-16 w-16 rounded-2xl bg-destructive/15 text-destructive flex items-center justify-center mb-4">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
        <p className="text-sm text-muted-foreground">
          {accessError
            ? "Your access could not be verified. Please ask an administrator to check your account."
            : `The ${module} module isn't enabled for your account. Please ask an administrator to enable it.`}
        </p>
      </motion.div>
    </div>
  );
};
