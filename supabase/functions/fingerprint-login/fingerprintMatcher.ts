export interface TouchFeatureTemplate {
  version: 2;
  pointCount: number;
  centroidX: number;
  centroidY: number;
  spreadX: number;
  spreadY: number;
  averagePressure: number;
  pathLength: number;
  directness: number;
  durationMs: number;
}

export interface StoredTouchProfile {
  version: 2;
  templates: TouchFeatureTemplate[];
}

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const isTouchTemplate = (value: unknown): value is TouchFeatureTemplate => {
  if (!value || typeof value !== "object") return false;
  const template = value as Record<string, unknown>;
  return template.version === 2 &&
    finite(template.pointCount) && template.pointCount >= 20 && template.pointCount <= 500 &&
    finite(template.centroidX) && template.centroidX >= 0 && template.centroidX <= 1 &&
    finite(template.centroidY) && template.centroidY >= 0 && template.centroidY <= 1 &&
    finite(template.spreadX) && template.spreadX >= 0 && template.spreadX <= 1 &&
    finite(template.spreadY) && template.spreadY >= 0 && template.spreadY <= 1 &&
    finite(template.averagePressure) && template.averagePressure >= 0 && template.averagePressure <= 1 &&
    finite(template.pathLength) && template.pathLength >= 0 && template.pathLength <= 20 &&
    finite(template.directness) && template.directness >= 0 && template.directness <= 1 &&
    finite(template.durationMs) && template.durationMs >= 150 && template.durationMs <= 15_000;
};

export const decodeStoredProfile = (encoded: string): StoredTouchProfile | null => {
  try {
    const parsed = JSON.parse(atob(encoded)) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const profile = parsed as Record<string, unknown>;
    if (profile.version !== 2 || !Array.isArray(profile.templates)) return null;
    if (profile.templates.length !== 3 || !profile.templates.every(isTouchTemplate)) return null;
    return profile as unknown as StoredTouchProfile;
  } catch {
    return null;
  }
};

const normalizedDifference = (a: number, b: number, tolerance: number) =>
  Math.abs(a - b) / tolerance;

export const templateDistance = (sample: TouchFeatureTemplate, enrolled: TouchFeatureTemplate) => {
  const scores = [
    normalizedDifference(sample.centroidX, enrolled.centroidX, 0.13),
    normalizedDifference(sample.centroidY, enrolled.centroidY, 0.13),
    normalizedDifference(sample.spreadX, enrolled.spreadX, 0.12),
    normalizedDifference(sample.spreadY, enrolled.spreadY, 0.12),
    normalizedDifference(sample.averagePressure, enrolled.averagePressure, 0.22),
    normalizedDifference(sample.pathLength, enrolled.pathLength, 0.75),
    normalizedDifference(sample.directness, enrolled.directness, 0.35),
    normalizedDifference(Math.log1p(sample.durationMs), Math.log1p(enrolled.durationMs), 0.55),
  ];

  return scores.reduce((total, score) => total + Math.min(score, 3), 0) / scores.length;
};

export const matchesStoredProfile = (sample: TouchFeatureTemplate, profile: StoredTouchProfile) => {
  const distances = profile.templates.map((template) => templateDistance(sample, template));
  const bestDistance = Math.min(...distances);
  const averageDistance = distances.reduce((total, distance) => total + distance, 0) / distances.length;
  return bestDistance <= 0.82 && averageDistance <= 1.05;
};

export const secureEqual = (left: string, right: string) => {
  const encoder = new TextEncoder();
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let difference = leftBytes.length ^ rightBytes.length;

  for (let index = 0; index < length; index += 1) {
    difference |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }

  return difference === 0;
};