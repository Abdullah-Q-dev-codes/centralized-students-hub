import {
  decodeStoredProfile,
  matchesStoredProfile,
  secureEqual,
  type StoredTouchProfile,
  type TouchFeatureTemplate,
} from "./fingerprintMatcher.ts";

const enrolled: TouchFeatureTemplate = {
  version: 2,
  pointCount: 34,
  centroidX: 0.48,
  centroidY: 0.52,
  spreadX: 0.09,
  spreadY: 0.11,
  averagePressure: 0.55,
  pathLength: 0.92,
  directness: 0.31,
  durationMs: 920,
};

const profile: StoredTouchProfile = {
  version: 2,
  templates: [enrolled, { ...enrolled, centroidX: 0.5 }, { ...enrolled, centroidY: 0.5 }],
};

Deno.test("accepts a close enrolled touch pattern", () => {
  const sample = { ...enrolled, centroidX: 0.5, averagePressure: 0.58, durationMs: 970 };
  if (!matchesStoredProfile(sample, profile)) throw new Error("Expected matching pattern");
});

Deno.test("rejects a different touch pattern", () => {
  const sample = {
    ...enrolled,
    centroidX: 0.82,
    centroidY: 0.18,
    spreadX: 0.3,
    pathLength: 2.8,
    directness: 0.9,
  };
  if (matchesStoredProfile(sample, profile)) throw new Error("Expected mismatched pattern");
});

Deno.test("legacy profiles fail closed", () => {
  const legacy = btoa(JSON.stringify({ pointCount: 40, avgX: 0.5, avgY: 0.5 }));
  if (decodeStoredProfile(legacy) !== null) throw new Error("Legacy profile must be rejected");
});

Deno.test("device token comparison requires an exact match", () => {
  if (!secureEqual("registered-device", "registered-device")) throw new Error("Equal token rejected");
  if (secureEqual("registered-device", "different-device")) throw new Error("Different token accepted");
});