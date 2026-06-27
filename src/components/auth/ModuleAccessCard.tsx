import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Layers, GraduationCap, Users as UsersIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ALL_MODULES, ModuleKey } from "@/hooks/useModuleAccess";

type Role = "student" | "teacher";

export const ModuleAccessCard = () => {
  const { toast } = useToast();
  const [role, setRole] = useState<Role>("student");
  const [map, setMap] = useState<Record<Role, Record<string, boolean>>>({
    student: {},
    teacher: {},
  });
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("module_access")
        .select("role, module, enabled");
      const next: Record<Role, Record<string, boolean>> = { student: {}, teacher: {} };
      (data || []).forEach((r: any) => {
        if (r.role === "student" || r.role === "teacher") {
          next[r.role as Role][r.module] = r.enabled;
        }
      });
      setMap(next);
    })();
  }, []);

  const toggle = async (module: ModuleKey, next: boolean) => {
    const key = `${role}:${module}`;
    setSavingKey(key);
    const prev = map[role][module] ?? true;
    setMap((m) => ({ ...m, [role]: { ...m[role], [module]: next } }));
    const { error } = await supabase
      .from("module_access")
      .upsert(
        { role: role as any, module, enabled: next, updated_at: new Date().toISOString() },
        { onConflict: "role,module" }
      );
    setSavingKey(null);
    if (error) {
      setMap((m) => ({ ...m, [role]: { ...m[role], [module]: prev } }));
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: next ? "Module enabled" : "Module disabled",
      description: `${module} is now ${next ? "accessible" : "blocked"} for ${role}s.`,
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="glass-card-premium border-border/50 overflow-hidden relative">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent via-primary to-[hsl(var(--gold))]" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Layers className="h-5 w-5 text-accent" /> Module Access Control
          </CardTitle>
          <CardDescription>
            Allow or deny each module per role. Admins always have full access.
            View-only privileges apply to students; teachers can edit where they already have permission.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={role} onValueChange={(v) => setRole(v as Role)}>
            <TabsList className="grid grid-cols-2 w-full mb-5 bg-secondary/40 border border-border/40">
              <TabsTrigger value="student" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary/90 data-[state=active]:to-primary/70 data-[state=active]:text-primary-foreground gap-2">
                <GraduationCap className="h-4 w-4" /> Student
              </TabsTrigger>
              <TabsTrigger value="teacher" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-accent/90 data-[state=active]:to-accent/70 data-[state=active]:text-accent-foreground gap-2">
                <UsersIcon className="h-4 w-4" /> Teacher
              </TabsTrigger>
            </TabsList>

            {(["student", "teacher"] as Role[]).map((r) => (
              <TabsContent key={r} value={r} className="mt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ALL_MODULES.map((m) => {
                    const enabled = map[r][m.key] ?? true;
                    const key = `${r}:${m.key}`;
                    return (
                      <div
                        key={m.key}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                          enabled
                            ? "border-emerald-500/30 bg-emerald-500/5"
                            : "border-destructive/30 bg-destructive/5"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">{m.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {enabled ? "Accessible" : "Blocked"}
                          </p>
                        </div>
                        <Switch
                          checked={enabled}
                          disabled={savingKey === key}
                          onCheckedChange={(v) => role === r && toggle(m.key, v)}
                        />
                      </div>
                    );
                  })}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </motion.div>
  );
};
