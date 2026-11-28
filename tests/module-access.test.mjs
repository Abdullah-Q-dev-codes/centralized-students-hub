import { expect, test } from "bun:test";
import { canAccessModule } from "../src/lib/moduleAccessPolicy.ts";

test("a disabled attendance module blocks a student", () => {
  expect(canAccessModule("attendance", "student", { attendance: false }, false)).toBe(false);
});

test("an enabled attendance module allows a teacher", () => {
  expect(canAccessModule("attendance", "teacher", { attendance: true }, false)).toBe(true);
});

test("admins retain access even when a module is disabled", () => {
  expect(canAccessModule("attendance", "admin", { attendance: false }, true)).toBe(true);
});

test("an account without a role is denied module access", () => {
  expect(canAccessModule("students", null, { students: true }, false)).toBe(false);
});

test("unconfigured modules remain enabled by default", () => {
  expect(canAccessModule("results", "student", {}, false)).toBe(true);
});