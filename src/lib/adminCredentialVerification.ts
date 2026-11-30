export type AdminCredentialResult =
  | "verified"
  | "invalid-credentials"
  | "not-admin"
  | "unavailable";

export interface AdminCredentialVerifier {
  signIn: (credentials: { email: string; password: string }) => Promise<{
    data: { user: { id: string } | null };
    error: unknown;
  }>;
  getRole: (userId: string) => Promise<string | null>;
}

export const verifyAdminCredentials = async (
  credentials: { email: string; password: string },
  verifier: AdminCredentialVerifier,
): Promise<AdminCredentialResult> => {
  try {
    const { data, error } = await verifier.signIn(credentials);
    if (error || !data.user) return "invalid-credentials";

    const role = await verifier.getRole(data.user.id);
    return role === "admin" ? "verified" : "not-admin";
  } catch {
    return "unavailable";
  }
};