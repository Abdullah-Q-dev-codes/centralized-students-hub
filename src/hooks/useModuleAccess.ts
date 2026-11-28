import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { canAccessModule } from "@/lib/moduleAccessPolicy";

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
  const location = useLocation();
  const [allowed, setAllowed] = useState<Record<string, boolean> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);

  useEffect(() => {
    let cancel = false;

    const loadAccess = async () => {
      if (isAdmin || !userRole) {
        setAllowed(null);
        setAccessError(false);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setAccessError(false);
      const { data, error } = await supabase
        .from("module_access")
        .select("module, enabled")
        .eq("role", userRole as any);
      if (cancel) return;
      if (error) {
        console.error("Error fetching module permissions:", error);
        setAllowed(Object.fromEntries(ALL_MODULES.map(({ key }) => [key, false])));
        setAccessError(true);
        setIsLoading(false);
        return;
      }
      const map: Record<string, boolean> = {};
      (data || []).forEach((r: any) => (map[r.module] = r.enabled));
      setAllowed(map);
      setIsLoading(false);
    };

    loadAccess();

    if (isAdmin || !userRole) {
      return () => {
        cancel = true;
      };
    }

    const onFocus = () => loadAccess();
    window.addEventListener("focus", onFocus);

    const channel = supabase
      .channel(`module-access-${userRole || "guest"}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "module_access", filter: userRole ? `role=eq.${userRole}` : undefined },
        () => loadAccess()
      )
      .subscribe();

    return () => {
      cancel = true;
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [userRole, isAdmin, location.pathname]);

  const canAccess = (m: ModuleKey) => canAccessModule(m, userRole, allowed, isAdmin);

  return { canAccess, allowed, isAdmin, isLoading, accessError };
};
