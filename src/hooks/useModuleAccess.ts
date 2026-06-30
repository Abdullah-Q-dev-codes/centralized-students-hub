import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type ModuleKey =
  | "dashboard"
  | "students"
  | "batches"
  | "attendance"
  | "results"
  | "marks"
  | "timetable"
  | "calendar";

export const ALL_MODULES: { key: ModuleKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "batches", label: "Batches" },
  { key: "attendance", label: "Attendance" },
  { key: "results", label: "Results" },
  { key: "marks", label: "Marks" },
  { key: "timetable", label: "Timetable" },
  { key: "students", label: "Students" },
  { key: "calendar", label: "Calendar" },
];

export const useModuleAccess = () => {
  const { userRole, isAdmin } = useAuth();
  const [allowed, setAllowed] = useState<Record<string, boolean> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    (async () => {
      if (isAdmin || !userRole) {
        setAllowed(null);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const { data } = await supabase
        .from("module_access")
        .select("module, enabled")
        .eq("role", userRole as any);
      if (cancel) return;
      const map: Record<string, boolean> = {};
      (data || []).forEach((r: any) => (map[r.module] = r.enabled));
      setAllowed(map);
      setIsLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [userRole, isAdmin]);

  const canAccess = (m: ModuleKey) => {
    if (isAdmin) return true;
    if (!allowed) return true; // until loaded, don't hide
    return allowed[m] !== false;
  };

  return { canAccess, allowed, isAdmin, isLoading };
};
