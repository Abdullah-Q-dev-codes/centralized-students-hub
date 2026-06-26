import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Lock, ShieldCheck, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const AccessSettingsCard = () => {
  const { toast } = useToast();
  const [enabled, setEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("students_login_enabled")
        .eq("id", true)
        .maybeSingle();
      if (data) setEnabled(!!data.students_login_enabled);
      setLoading(false);
    })();
  }, []);

  const toggle = async (next: boolean) => {
    setSaving(true);
    const prev = enabled;
    setEnabled(next);
    const { error } = await supabase
      .from("app_settings")
      .update({ students_login_enabled: next, updated_at: new Date().toISOString() })
      .eq("id", true);
    setSaving(false);
    if (error) {
      setEnabled(prev);
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: next ? "Student access enabled" : "Student access disabled",
      description: next
        ? "Students can now log in normally."
        : "Only admins can log in. Students will see Access Denied.",
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="glass-card-premium border-border/50 overflow-hidden relative">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-accent to-[hsl(var(--warning))]" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <ShieldCheck className="h-5 w-5 text-primary" /> Access Control
          </CardTitle>
          <CardDescription>
            Master switch for non-admin login. When disabled, only administrators can sign in to the application.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border/40 bg-secondary/30">
            <div className="flex items-start gap-3 min-w-0">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${enabled ? "bg-emerald-500/15 text-emerald-500" : "bg-destructive/15 text-destructive"}`}>
                <Lock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-foreground">Allow student & user login</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Turn this OFF to instantly lock the app for all non-admin accounts.
                </p>
              </div>
            </div>
            <Switch checked={enabled} onCheckedChange={toggle} disabled={loading || saving} />
          </div>

          {!enabled && (
            <div className="flex items-start gap-3 p-3 rounded-xl border border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-sm">
              <AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
              <span className="text-foreground/90">
                Access is currently restricted to <b>admins only</b>. Any student attempting to log in will be denied immediately.
              </span>
            </div>
          )}

          <div className="text-xs text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground/80 mb-1">Student role permissions</p>
            Students can <span className="text-emerald-500 font-medium">view</span> their own data
            but cannot insert, update, or delete records anywhere in the system.
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
