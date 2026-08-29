import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import {
  Loader2,
  Check,
  X,
  Clock,
  BookOpen,
  Sparkles,
  Plus,
  Minus,
  CalendarDays,
  PieChart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { notifyDbError } from "@/lib/dbErrors";
import type { Student } from "@/types/database.types";

type Status = "present" | "absent" | "late" | null;

interface PeriodDef {
  slotId: number;
  subject: string;
  isOd: boolean;
}

interface Props {
  batchId: string;
  batchName: string;
  students: Student[];
  selectedDate: Date;
}

const nextStatus = (s: Status): Status =>
  s === null ? "present" : s === "present" ? "absent" : s === "absent" ? "late" : null;

const accents = [
  "from-primary/25 to-primary/5 text-primary",
  "from-accent/25 to-accent/5 text-accent",
  "from-warning/25 to-warning/5 text-warning",
  "from-info/25 to-info/5 text-info",
];

export const SubjectWiseAttendance = ({ batchId, batchName, students, selectedDate }: Props) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const dateKey = format(selectedDate, "yyyy-MM-dd");

  // Map JS weekday (Sun=0) → timetable day id (Mon = 1 ... Sat = 6)
  const weekdayIndex = selectedDate.getDay();
  const timetableDayId = weekdayIndex === 0 ? 7 : weekdayIndex;
  const isSunday = weekdayIndex === 0;

  const [marks, setMarks] = useState<Record<string, Record<number, Status>>>({});
  const [extraPeriods, setExtraPeriods] = useState<PeriodDef[]>([]);
  const [odDialogOpen, setOdDialogOpen] = useState(false);
  const [odName, setOdName] = useState("OD");

  // Timetable for the day
  const { data: slots, isLoading: loadingSlots } = useQuery({
    queryKey: ["timetable-day", batchId, timetableDayId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("timetable")
        .select("slot_id, subject")
        .eq("batch_id", batchId)
        .eq("day_id", timetableDayId)
        .order("slot_id");
      if (error) throw error;
      return (data || [])
        .filter((r) => (r.subject || "").trim() !== "")
        .map((r) => ({ slotId: r.slot_id, subject: r.subject, isOd: false })) as PeriodDef[];
    },
    enabled: !!batchId,
  });

  const periods: PeriodDef[] = useMemo(
    () => [...(slots || []), ...extraPeriods],
    [slots, extraPeriods]
  );

  // Existing saved records for the date
  const { data: saved } = useQuery({
    queryKey: ["subject-attendance", batchId, dateKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subject_attendance")
        .select("*")
        .eq("batch_id", batchId)
        .eq("date", dateKey);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!batchId,
  });

  useEffect(() => {
    const next: Record<string, Record<number, Status>> = {};
    (saved || []).forEach((r) => {
      next[r.student_id] = { ...(next[r.student_id] || {}), [r.slot_id]: r.status as Status };
    });
    setMarks(next);
    const odRows = (saved || []).filter((r) => r.is_od);
    if (odRows.length) {
      const uniq = new Map<number, PeriodDef>();
      odRows.forEach((r) => uniq.set(r.slot_id, { slotId: r.slot_id, subject: r.subject_name, isOd: true }));
      setExtraPeriods(Array.from(uniq.values()).sort((a, b) => a.slotId - b.slotId));
    } else {
      setExtraPeriods([]);
    }
  }, [saved, dateKey, batchId]);

  // All-time records for the analytics tab
  const { data: allRecords } = useQuery({
    queryKey: ["subject-attendance-all", batchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subject_attendance")
        .select("student_id, subject_name, status")
        .eq("batch_id", batchId);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!batchId,
  });

  const toggle = (studentId: string, slotId: number) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), [slotId]: nextStatus(prev[studentId]?.[slotId] ?? null) },
    }));
  };

  const markColumn = (slotId: number, status: Status) => {
    setMarks((prev) => {
      const next = { ...prev };
      students.forEach((s) => {
        next[s.id] = { ...(next[s.id] || {}), [slotId]: status };
      });
      return next;
    });
  };

  const addExtraPeriod = () => {
    setOdName("OD");
    setOdDialogOpen(true);
  };

  const confirmExtraPeriod = () => {
    const maxSlot = periods.reduce((m, p) => Math.max(m, p.slotId), 0);
    setExtraPeriods((prev) => [
      ...prev,
      { slotId: maxSlot + 1, subject: odName.trim() || "OD", isOd: true },
    ]);
    setOdDialogOpen(false);
  };

  const removeExtraPeriod = () => {
    setExtraPeriods((prev) => prev.slice(0, -1));
  };

  const save = useMutation({
    mutationFn: async () => {
      const rows: any[] = [];
      students.forEach((s) => {
        periods.forEach((p) => {
          const status = marks[s.id]?.[p.slotId];
          if (!status) return;
          rows.push({
            batch_id: batchId,
            student_id: s.id,
            date: dateKey,
            slot_id: p.slotId,
            subject_name: p.subject,
            is_od: p.isOd,
            status,
          });
        });
      });
      if (!rows.length) throw new Error("Nothing marked yet");
      const { error } = await supabase
        .from("subject_attendance")
        .upsert(rows, { onConflict: "student_id,date,slot_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subject-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-all"] });
      toast({
        title: "Subject attendance saved",
        description: `${format(selectedDate, "EEEE, MMMM d")} · ${batchName}`,
      });
    },
    onError: (e) => notifyDbError(e, "save subject attendance"),
  });

  const markedCount = students.filter((s) =>
    periods.some((p) => marks[s.id]?.[p.slotId])
  ).length;

  const subjectStats = useMemo(() => {
    const map = new Map<string, { total: number; present: number }>();
    (allRecords || []).forEach((r) => {
      const cur = map.get(r.subject_name) || { total: 0, present: 0 };
      cur.total += 1;
      if (r.status === "present") cur.present += 1;
      else if (r.status === "late") cur.present += 0.5;
      map.set(r.subject_name, cur);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allRecords]);

  const studentSubjectPct = (studentId: string, subject: string) => {
    const recs = (allRecords || []).filter(
      (r) => r.student_id === studentId && r.subject_name === subject
    );
    if (!recs.length) return null;
    const present = recs.reduce(
      (sum, r) => sum + (r.status === "present" ? 1 : r.status === "late" ? 0.5 : 0),
      0
    );
    return Math.round((present / recs.length) * 100);
  };

  return (
    <div className="space-y-5">
      {/* Day banner */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 p-5 aurora-bg">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/30 to-accent/20 flex items-center justify-center">
              <CalendarDays className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Subject-wise attendance
              </p>
              <h3 className="text-xl font-bold gradient-text">
                {format(selectedDate, "EEEE, MMMM d")}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Following {format(selectedDate, "EEEE")}'s timetable · {batchName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-primary/30 text-primary">
              {periods.length} periods
            </Badge>
            <Badge variant="outline" className="border-accent/30 text-accent">
              {markedCount}/{students.length} marked
            </Badge>
          </div>
        </div>
      </div>

      <Tabs defaultValue="mark" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-11">
          <TabsTrigger value="mark" className="gap-2 text-sm">
            <BookOpen className="h-4 w-4" /> Mark
          </TabsTrigger>
          <TabsTrigger value="insights" className="gap-2 text-sm">
            <PieChart className="h-4 w-4" /> Insights
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="mt-4 space-y-4">
          {loadingSlots ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : periods.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center">
              <BookOpen className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
              <p className="text-sm text-muted-foreground">
                {isSunday
                  ? "No timetable configured for Sunday."
                  : `No subjects found in the timetable for ${format(selectedDate, "EEEE")}.`}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Add subjects in the Timetable module, or add an extra OD period below.
              </p>
              <Button variant="outline" size="sm" className="mt-4 gap-2" onClick={addExtraPeriod}>
                <Plus className="h-4 w-4" /> Add extra period
              </Button>
            </div>
          ) : (
            <>
              {/* Subject chips */}
              <div className="flex flex-wrap gap-2">
                {periods.map((p, i) => (
                  <div
                    key={p.slotId}
                    className={cn(
                      "rounded-xl border border-white/10 bg-gradient-to-br px-3 py-2",
                      accents[i % accents.length]
                    )}
                  >
                    <p className="text-[10px] uppercase tracking-wider opacity-70">
                      P{i + 1} {p.isOd && "· OD"}
                    </p>
                    <p className="text-sm font-semibold text-foreground">{p.subject}</p>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        onClick={() => markColumn(p.slotId, "present")}
                        className="rounded-md bg-green-500/15 px-2 py-0.5 text-[10px] font-medium text-green-400 hover:bg-green-500/25"
                      >
                        All P
                      </button>
                      <button
                        onClick={() => markColumn(p.slotId, "absent")}
                        className="rounded-md bg-red-500/15 px-2 py-0.5 text-[10px] font-medium text-red-400 hover:bg-red-500/25"
                      >
                        All A
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/30 px-4 py-2.5">
                <span className="text-sm text-muted-foreground">Extra / OD periods</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={removeExtraPeriod}
                    disabled={extraPeriods.length === 0}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-6 text-center font-semibold">{extraPeriods.length}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={addExtraPeriod}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Student rows */}
              <div className="rounded-2xl border border-border overflow-hidden divide-y divide-border">
                {students.map((s, idx) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.4) }}
                    className="p-3 hover:bg-secondary/20 transition-colors"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 flex items-center justify-center text-sm font-semibold text-primary">
                        {s.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{s.full_name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono">{s.roll_number}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {periods.map((p, i) => {
                        const st = marks[s.id]?.[p.slotId] ?? null;
                        return (
                          <button
                            key={p.slotId}
                            onClick={() => toggle(s.id, p.slotId)}
                            title={p.subject}
                            className={cn(
                              "h-11 min-w-[64px] rounded-xl px-2 text-[11px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5",
                              st === "present" && "bg-green-500 text-white shadow-lg shadow-green-500/20",
                              st === "absent" && "bg-red-500 text-white shadow-lg shadow-red-500/20",
                              st === "late" && "bg-yellow-500 text-white shadow-lg shadow-yellow-500/20",
                              st === null &&
                                "bg-secondary border border-border text-muted-foreground hover:border-primary/50"
                            )}
                          >
                            <span className="truncate max-w-[60px]">{p.subject}</span>
                            <span className="opacity-80">
                              {st === "present" ? "P" : st === "absent" ? "A" : st === "late" ? "L" : `P${i + 1}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                ))}
              </div>

              <Button
                className="w-full h-12 gap-2 btn-premium text-primary-foreground"
                onClick={() => save.mutate()}
                disabled={save.isPending}
              >
                {save.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Save subject attendance
              </Button>
            </>
          )}
        </TabsContent>

        <TabsContent value="insights" className="mt-4 space-y-4">
          {subjectStats.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No subject attendance recorded yet.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {subjectStats.map(([subject, v], i) => {
                  const pct = Math.round((v.present / v.total) * 100);
                  return (
                    <div
                      key={subject}
                      className={cn(
                        "rounded-2xl border border-white/10 bg-gradient-to-br p-4",
                        accents[i % accents.length]
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground truncate">{subject}</p>
                      <p className="text-3xl font-bold mt-1">{pct}%</p>
                      <p className="text-[11px] text-muted-foreground">{v.total} entries</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-border overflow-hidden divide-y divide-border">
                {students.map((s) => (
                  <div key={s.id} className="p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      <p className="font-medium text-foreground text-sm">{s.full_name}</p>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {s.roll_number}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {subjectStats.map(([subject]) => {
                        const pct = studentSubjectPct(s.id, subject);
                        if (pct === null) return null;
                        return (
                          <Badge
                            key={subject}
                            variant="outline"
                            className={cn(
                              "text-[11px]",
                              pct >= 75
                                ? "border-green-500/40 text-green-400"
                                : pct >= 50
                                ? "border-yellow-500/40 text-yellow-400"
                                : "border-red-500/40 text-red-400"
                            )}
                          >
                            {subject}: {pct}%
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* OD / extra period dialog */}
      <Dialog open={odDialogOpen} onOpenChange={setOdDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" /> Extra period
            </DialogTitle>
            <DialogDescription>
              This period is not in {format(selectedDate, "EEEE")}'s timetable. Name the subject it
              should be saved under, or keep it as OD.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="od-subject">Subject name</Label>
            <Input
              id="od-subject"
              value={odName}
              onChange={(e) => setOdName(e.target.value)}
              placeholder="OD"
              style={{ fontSize: 16 }}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {["OD", "Seminar", "Library", "Sports"].map((q) => (
                <button
                  key={q}
                  onClick={() => setOdName(q)}
                  className="rounded-lg border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-primary/50 hover:text-primary"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOdDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmExtraPeriod} className="gap-2">
              <Plus className="h-4 w-4" /> Add period
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
