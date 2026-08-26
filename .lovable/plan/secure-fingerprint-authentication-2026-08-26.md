# Secure Fingerprint Authentication

## Goal
Prevent unregistered touch patterns from authenticating on both the main login and the protected Auth Management screen, while preserving the current mobile-friendly biometric experience.

## Changes
- Replace the current device-token-only check with server-side comparison against the fingerprint pattern stored during enrollment.
- Store a versioned, normalized biometric feature profile so new enrollments can be validated consistently.
- Require both the registered device binding and a sufficiently close enrolled pattern; reject malformed, replay-like, or mismatched captures with a clear message.
- Keep session creation exclusively inside the verified edge-function path.
- Update the login and Auth Management flows so access is granted only from the successful verified result, with polished scanning, success, and denied states.
- Preserve existing password login, roles, data permissions, and unrelated module behavior.

## Compatibility
- Existing touch enrollments will be parsed and checked where possible.
- If an old enrollment does not contain enough reliable pattern data, it will fail closed and prompt the administrator to re-register it rather than granting access.

## Validation
- Test missing and malformed fingerprint requests.
- Test an incorrect pattern on a registered device and confirm rejection.
- Test a valid enrolled pattern and confirm session creation.
- Verify the login and Auth Management screens at desktop and phone widths.

## Technical Details
- Update the touch-feature encoder in the React hook.
- Harden `fingerprint-login` with schema validation, constant-time device-token comparison, enrollment feature parsing, similarity thresholds, and generic authentication errors.
- Add focused Deno tests for the matcher and deploy/test the edge function.
