// Sort students by the trailing numeric segment of their roll number.
// Examples: "MCA2024001" -> 1, "B-102" -> 102, "RN-007" -> 7.
// Falls back to a full-string compare when no trailing digits exist.
export const rollTail = (roll?: string | null): number => {
  if (!roll) return Number.MAX_SAFE_INTEGER;
  const m = String(roll).match(/(\d+)\s*$/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
};

export function sortByRollTail<T extends { roll_number?: string | null; full_name?: string | null }>(
  list: T[] | null | undefined
): T[] {
  if (!list) return [];
  return [...list].sort((a, b) => {
    const da = rollTail(a.roll_number);
    const db = rollTail(b.roll_number);
    if (da !== db) return da - db;
    return String(a.roll_number || a.full_name || "").localeCompare(
      String(b.roll_number || b.full_name || "")
    );
  });
}
