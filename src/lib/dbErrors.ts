import { toast } from "@/hooks/use-toast";

/**
 * Detect Supabase / Postgres permission errors (RLS violations, missing grants)
 * and surface a beautiful, meaningful message instead of cryptic SQL text.
 */
export const isPermissionError = (error: any): boolean => {
  if (!error) return false;
  const code = String(error.code || "").toLowerCase();
  const msg = String(error.message || error.error_description || "").toLowerCase();
  return (
    code === "42501" ||
    code === "pgrst301" ||
    code === "pgrst302" ||
    code === "pgrst204" && msg.includes("permission") ||
    msg.includes("row-level security") ||
    msg.includes("row level security") ||
    msg.includes("access_restricted_student") ||
    msg.includes("do not have privileges") ||
    msg.includes("violates row-level") ||
    msg.includes("permission denied") ||
    msg.includes("not allowed") ||
    msg.includes("insufficient_privilege")
  );
};

export const notifyDbError = (error: any, action = "perform this action") => {
  if (isPermissionError(error)) {
    toast({
      title: "🔒 Access Restricted",
      description: `You don't have the privileges to ${action}. Please contact an administrator if you believe this is a mistake.`,
      variant: "destructive",
    });
    return true;
  }
  toast({
    title: "Something went wrong",
    description: error?.message || `Failed to ${action}. Please try again.`,
    variant: "destructive",
  });
  return false;
};
