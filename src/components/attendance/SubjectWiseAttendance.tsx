import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, BookOpen, Timer, UserCheck, TrendingUp, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CircularProgress } from "@/components/attendance/CircularProgress";
import { useBatchSubjects } from "@/hooks/useBatchSubjects";
import type { Student } from "@/types/database.types";

interface Props {
  batchId: string;
  batchName: string;
  students: Student[];
  selectedDate?: Date;
}

const weight = (s: string) => (s === "present" ? 1 : s === "late" ? 0.5 : 0);

const tone = (pct: number | null) => {
  if (pct === null) return "bg-secondary/40 text-muted-foreground border-border/40";
  if (pct < 50) return "bg-destructive/15 text-destructive border-destructive/30";
  if (pct < 75) return "bg-warning/15 text-warning border-warning/30";
  return "bg-success/15 text-success border-success/30";
};

export const SubjectWiseAttendance = ({ batchId, batchName, students }: Props) => {
  const [focused, setFocused] = useState<Student | null>(null);

  const { data: subjects } = useBatchSubjects(batchId);

  const { data: records, isLoading } = useQuery({
    queryKey: ["subject-attendance-matrix", batchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subject_attendance")
        .select("student_id, subject_name, status, is_od")
        .eq("batch_id", batchId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!batchId,
  });

  /** Column headings: batch subjects first, then any extra/OD subject seen in records. */
  const columns = useMemo(() => {
    const names = new Set<string>((subjects || []).map((s) => s.name));
    (records || []).forEach((r: any) => names.add(r.subject_name));
    return Array.from(names);
  }, [subjects, records]);

  const shortOf = (name: string) => {
    const s = (subjects || []).find((x) => x.name === name);
    return (s?.code || name).slice(0, 4).toUpperCase();
  };

  /** studentId -> subject -> { present, total } */
  const stats = useMemo(() => {
    const map: Record<string, Record<string, { present: number; total: number }>> = {};
    (records || []).forEach((r: any) => {
      const bucket = (map[r.student_id] ||= {});
      const cell = (bucket[r.subject_name] ||= { present: 0, total: 0 });
      cell.total += 1;
      cell.present += weight(r.status);
    });
    return map;
  }, [records]);

  const pctOf = (studentId: string, subject: string): number | null => {
    const c = stats[studentId]?.[subject];
    if (!c || c.total === 0) return null;
    return (c.present / c.total) * 100;
  };

  const overallOf = (studentId: string) => {
    const buckets = Object.values(stats[studentId] || {});
    const total = buckets.reduce((a, b) => a + b.total, 0);
    const present = buckets.reduce((a, b) => a + b.present, 0);
    return { total, present, pct: total ? (present / total) * 100 : 0 };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (columns.length === 0) {
    return (
      <div className="py-16 text-center space-y-2">
        <BookOpen className="h-10 w-10 mx-auto text-muted-foreground opacity-50" />
        <p className="font-medium text-foreground">No subjects yet</p>
        <p className="text-sm text-muted-foreground">
          Add subjects in Timetable → Subjects, schedule them, then mark attendance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-r from-primary/15 via-accent/10 to-transparent p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Subject-wise tracking</p>
            <h3 className="text-lg font-bold text-foreground">{batchName}</h3>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="gap-1"><BookOpen className="h-3 w-3" />{columns.length} subjects</Badge>
            <Badge variant="secondary" className="gap-1"><UserCheck className="h-3 w-3" />{students.length} students</Badge>
          </div>
        </div>
      </div>

      {/* Matrix */}
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-secondary/50">
                <th className="sticky left-0 z-10 bg-secondary/95 backdrop-blur px-3 py-3 text-left font-semibold min-w-[150px]">
                  Student
                </th>
                {columns.map((c) => (
                  <th key={c} className="px-2 py-3 text-center font-semibold min-w-[74px]">
                    <span className="block font-mono text-xs text-primary">{shortOf(c)}</span>
                    <span className="block text-[10px] font-normal text-muted-foreground truncate max-w-[80px] mx-auto">
                      {c}
                    </span>
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold min-w-[80px]">Overall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {students.map((s, i) => {
                const o = overallOf(s.id);
                return (
                  <motion.tr
                    key={s.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="hover:bg-secondary/20 transition-colors cursor-pointer"
                    onClick={() => setFocused(s)}
                  >
                    <td className="sticky left-0 z-10 bg-card/95 backdrop-blur px-3 py-2.5">
                      <p className="font-medium text-foreground truncate max-w-[160px]">{s.full_name}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{s.roll_number}</p>
                    </td>
                    {columns.map((c) => {
                      const p = pctOf(s.id, c);
                      return (
                        <td key={c} className="px-1.5 py-2 text-center">
                          <span
                            className={cn(
                              "inline-flex h-9 min-w-[52px] items-center justify-center rounded-lg border text-xs font-semibold",
                              tone(p)
                            )}
                          >
                            {p === null ? "—" : `${p.toFixed(0)}%`}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center">
                      <span className={cn("inline-flex h-9 min-w-[56px] items-center justify-center rounded-lg border text-xs font-bold", tone(o.total ? o.pct : null))}>
                        {o.total ? `${o.pct.toFixed(0)}%` : "—"}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground text-center">Tap a student row for the full subject breakdown.</p>

      {/* Focused student breakdown */}
      {focused && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card p-4 space-y-4"
        >
          <div className="flex items-start gap-4">
            <CircularProgress percentage={overallOf(focused.id).pct} size={72} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground truncate">{focused.full_name}</p>
              <p className="text-xs font-mono text-muted-foreground">{focused.roll_number}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="outline" className="gap-1 text-xs">
                  <Timer className="h-3 w-3" /> {overallOf(focused.id).total} hrs total
                </Badge>
                <Badge variant="outline" className="gap-1 text-xs text-success border-success/30">
                  <TrendingUp className="h-3 w-3" /> {overallOf(focused.id).present} hrs present
                </Badge>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setFocused(null)} data-readonly-safe="true">
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {columns.map((c) => {
              const cell = stats[focused.id]?.[c];
              const p = pctOf(focused.id, c);
              return (
                <div key={c} className="rounded-xl border border-border/60 bg-background/40 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-foreground truncate">{c}</span>
                    <span className="font-mono text-muted-foreground">
                      {cell ? `${cell.present}/${cell.total} hrs` : "no data"}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        p === null ? "bg-muted" : p < 50 ? "bg-destructive" : p < 75 ? "bg-warning" : "bg-success"
                      )}
                      style={{ width: `${p ?? 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
};
