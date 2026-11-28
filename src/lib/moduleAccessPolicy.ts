export const canAccessModule = (
  module: string,
  userRole: string | null,
  allowed: Record<string, boolean> | null,
  isAdmin: boolean,
): boolean => {
  if (isAdmin) return true;
  if (!userRole || !allowed) return false;
  return allowed[module] !== false;
};