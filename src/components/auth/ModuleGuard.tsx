import { ReactNode } from "react";
import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";
import { useModuleAccess, ModuleKey } from "@/hooks/useModuleAccess";

export const ModuleGuard = ({
  module,
  children,
}: {
  module: ModuleKey;
  children: ReactNode;
}) => {
  const { canAccess } = useModuleAccess();
  if (canAccess(module)) return <>{children}</>;
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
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
          The administrator has disabled access to the{" "}
          <span className="font-semibold text-foreground capitalize">{module}</span> module
          for your role.
        </p>
      </motion.div>
    </div>
  );
};
