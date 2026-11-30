import { expect, test } from "bun:test";
import { verifyAdminCredentials } from "../src/lib/adminCredentialVerification.ts";

test("correct admin credentials unlock Auth Management", async () => {
  const result = await verifyAdminCredentials(
    { email: "admin@example.test", password: "valid-password" },
    {
      signIn: async () => ({ data: { user: { id: "admin-1" } }, error: null }),
      getRole: async () => "admin",
    },
  );

  expect(result).toBe("verified");
});

test("valid non-admin credentials do not unlock Auth Management", async () => {
  const result = await verifyAdminCredentials(
    { email: "teacher@example.test", password: "valid-password" },
    {
      signIn: async () => ({ data: { user: { id: "teacher-1" } }, error: null }),
      getRole: async () => "teacher",
    },
  );

  expect(result).toBe("not-admin");
});

test("database verification failures are reported as unavailable", async () => {
  const result = await verifyAdminCredentials(
    { email: "admin@example.test", password: "valid-password" },
    {
      signIn: async () => ({ data: { user: { id: "admin-1" } }, error: null }),
      getRole: async () => {
        throw new Error("role lookup failed");
      },
    },
  );

  expect(result).toBe("unavailable");
});