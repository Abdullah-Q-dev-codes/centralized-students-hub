import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import {
  Loader2,
  Check,
  Clock,
  BookOpen,
  Plus,
  Minus,
  CalendarDays,
  PieChart,
  UserCheck,
  UserX,
  Timer,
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
import { CircularProgress } from "@/components/attendance/CircularProgress";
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

const weight = (s: string) => (s === "present" ? 1 : s === "late" ? 0.5 : 0);

export const SubjectWiseAttendance = ({ batchId, batchName, students, selectedDate }: Props) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const dateKey = format(selectedDate, "yyyy-MM-dd");

  const weekdayIndex = selectedDate.getDay();
  const timetableDayId = weekdayIndex === 0 ? 7 : weekdayIndex;
  const isSunday = weekdayIndex === 0;

  const [marks, setMarks] = useState<Record<string, Record<number, Status>>>({});
  const [extraPeriods, setExtraPeriods] = useState<PeriodDef[]>([]);
  const [odDialogOpen, setOdDialogOpen] = useState(false);
  const [odName, setOdName] = useState("OD");
  const [activeSlot, setActiveSlot] = useState<number | null>(null);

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

  useEffect(() => {
    if (!periods.length) {
      setActiveSlot(null);
      return;
    }
    if (activeSlot === null || !periods.some((p) => p.slotId === activeSlot)) {
      setActiveSlot(periods[0].slotId);
    }
  }, [periods, activeSlot]);

  const activePeriod = periods.find((p) => p.slotId === activeSlot) || null;
  const activeIndex = periods.findIndex((p) => p.slotId === activeSlot);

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
      odRows.forEach((r) =>
        uniq.set(r.slot_id, { slotId: r.slot_id, subject: r.subject_name, isOd: true })
      );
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
      [studentId]: {
        ...(prev[studentId] || {}),
        [slotId]: nextStatus(prev[studentId]?.[slotId] ?? null),
      },
    }));
  };

  const setStatus = (studentId: string, slotId: number, status: Status) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), [slotId]: status },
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
    const slotId = maxSlot + 1;
    setExtraPeriods((prev) => [...prev, { slotId, subject: odName.trim() || "OD", isOd: true }]);
    setActiveSlot(slotId);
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
      return rows.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["subject-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-all"] });
      toast({
        title: `Saved ${count} entries`,
        description: `${format(selectedDate, "EEEE, MMMM d")} · ${batchName}`,
      });
    },
    onError: (e: any) => {
      if (e?.message === "Nothing marked yet") {
        toast({
          title: "Nothing to save",
          description: "Mark at least one student before saving.",
          variant: "destructive",
        });
        return;
      }
      notifyDbError(e, "save subject attendance");
    },
  });

  const slotMarked = (slotId: number) =>
    students.filter((s) => marks[s.id]?.[slotId]).length;

  const markedCount = students.filter((s) => periods.some((p) => marks[s.id]?.[p.slotId])).length;

  const subjects = useMemo(() => {
    const set = new Set<string>();
    periods.forEach((p) => set.add(p.subject));
    (allRecords || []).forEach((r) => set.add(r.subject_name));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [periods, allRecords]);

  const subjectStats = useMemo(() => {
    const map = new Map<string, { total: number; present: number }>();
    (allRecords || []).forEach((r) => {
      const cur = map.get(r.subject_name) || { total: 0, present: 0 };
      cur.total += 1;
      cur.present += weight(r.status);
      map.set(r.subject_name, cur);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allRecords]);

  const studentStats = useMemo(() => {
    const map = new Map<
      string,
      { totalHours: number; presentHours: number; subjects: Map<string, { t: number; p: number }> }
    >();
    (allRecords || []).forEach((r) => {
      const cur =
        map.get(r.student_id) || { totalHours: 0, presentHours: 0, subjects: new Map() };
      cur.totalHours += 1;
      cur.presentHours += weight(r.status);
      const sub = cur.subjects.get(r.subject_name) || { t: 0, p: 0 };
      sub.t += 1;
      sub.p += weight(r.status);
      cur.subjects.set(r.subject_name, sub);
      map.set(r.student_id, cur);
    });
    return map;
  }, [allRecords]);

  const todayStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    students.forEach((s) => {
      periods.forEach((p) => {
        const st = marks[s.id]?.[p.slotId];
        if (st === "present") present++;
        else if (st === "absent") absent++;
        else if (st === "late") late++;
      });
    });
    return { present, absent, late };
  }, [marks, students, periods]);

  return (
    <div className="space-y-5">
      {/* Day banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 p-5 aurora-bg">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/30 to-accent/20 flex items-center justify-center">
              <CalendarDays className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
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
            <PieChart className="h-4 w-4" /> Tracking
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="mt-4 space-y-4">
          {loadingSlots ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : periods.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border p-8 text-center">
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
              {/* Subject selector — common for all students */}
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground px-1">
                  Select period / subject
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                  {periods.map((p, i) => {
                    const active = p.slotId === activeSlot;
                    return (
                      <button
                        key={p.slotId}
                        onClick={() => setActiveSlot(p.slotId)}
                        className={cn(
                          "shrink-0 rounded-2xl border px-4 py-2.5 text-left transition-all",
                          active
                            ? "border-primary/60 bg-gradient-to-br from-primary/25 to-accent/10 shadow-lg shadow-primary/10"
                            : "border-border bg-secondary/30 hover:border-primary/40"
                        )}
                      >
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          P{i + 1} {p.isOd && "· OD"}
                        </p>
                        <p className="text-sm font-semibold text-foreground max-w-[130px] truncate">
                          {p.subject}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {slotMarked(p.slotId)}/{students.length} marked
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active subject header */}
              {activePeriod && (
                <div
                  className={cn(
                    "rounded-3xl border border-white/10 bg-gradient-to-br p-4",
                    accents[Math.max(activeIndex, 0) % accents.length]
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] opacity-70">
                        Period {activeIndex + 1} {activePeriod.isOd && "· OD"}
                      </p>
                      <h4 className="text-lg font-bold text-foreground">{activePeriod.subject}</h4>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 border-green-500/40 text-green-400"
                        onClick={() => markColumn(activePeriod.slotId, "present")}
                      >
                        <UserCheck className="h-3.5 w-3.5" /> All present
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 border-red-500/40 text-red-400"
                        onClick={() => markColumn(activePeriod.slotId, "absent")}
                      >
                        <UserX className="h-3.5 w-3.5" /> All absent
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-background/40 py-2">
                      <p className="text-lg font-bold text-green-400">{todayStats.present}</p>
                      <p className="text-[10px] text-muted-foreground">Present today</p>
                    </div>
                    <div className="rounded-xl bg-background/40 py-2">
                      <p className="text-lg font-bold text-red-400">{todayStats.absent}</p>
                      <p className="text-[10px] text-muted-foreground">Absent today</p>
                    </div>
                    <div className="rounded-xl bg-background/40 py-2">
                      <p className="text-lg font-bold text-yellow-400">{todayStats.late}</p>
                      <p className="text-[10px] text-muted-foreground">Late today</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Students one by one for the selected subject */}
              {activePeriod && (
                <div className="rounded-3xl border border-border overflow-hidden divide-y divide-border">
                  {students.map((s, idx) => {
                    const st = marks[s.id]?.[activePeriod.slotId] ?? null;
                    const stats = studentStats.get(s.id);
                    const sub = stats?.subjects.get(activePeriod.subject);
                    const pct = sub && sub.t > 0 ? Math.round((sub.p / sub.t) * 100) : null;
                    return (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                        className="flex items-center gap-3 p-3 hover:bg-secondary/20 transition-colors"
                      >
                        <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 flex items-center justify-center text-sm font-semibold text-primary">
                          {s.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground truncate">{s.full_name}</p>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            {s.roll_number}
                            {pct !== null && (
                              <span
                                className={cn(
                                  "ml-2",
                                  pct >= 75
                                    ? "text-green-400"
                                    : pct >= 50
                                    ? "text-yellow-400"
                                    : "text-red-400"
                                )}
                              >
                                {pct}% in this subject
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          {(["present", "absent", "late"] as const).map((v) => (
                            <button
                              key={v}
                              onClick={() => setStatus(s.id, activePeriod.slotId, st === v ? null : v)}
                              className={cn(
                                "h-10 w-10 rounded-xl text-xs font-bold transition-all",
                                st === v && v === "present" &&
                                  "bg-green-500 text-white shadow-lg shadow-green-500/25",
                                st === v && v === "absent" &&
                                  "bg-red-500 text-white shadow-lg shadow-red-500/25",
                                st === v && v === "late" &&
                                  "bg-yellow-500 text-white shadow-lg shadow-yellow-500/25",
                                st !== v &&
                                  "bg-secondary border border-border text-muted-foreground hover:border-primary/50"
                              )}
                            >
                              {v === "present" ? "P" : v === "absent" ? "A" : "L"}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl border border-border bg-secondary/30 px-4 py-2.5">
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
            <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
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
                        "rounded-3xl border border-white/10 bg-gradient-to-br p-4",
                        accents[i % accents.length]
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground truncate">{subject}</p>
                      <p className="text-3xl font-bold mt-1">{pct}%</p>
                      <p className="text-[11px] text-muted-foreground">
                        {v.present}h / {v.total}h
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                {students.map((s) => {
                  const stats = studentStats.get(s.id);
                  const total = stats?.totalHours ?? 0;
                  const present = stats?.presentHours ?? 0;
                  const pct = total > 0 ? (present / total) * 100 : 0;
                  return (
                    <div
                      key={s.id}
                      className="rounded-3xl border border-border bg-card/60 p-4 space-y-3"
                    >
                      <div className="flex items-center gap-3">
                        <CircularProgress percentage={pct} size={68} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground truncate">{s.full_name}</p>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            {s.roll_number}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <Badge variant="outline" className="gap-1 text-[10px]">
                              <Timer className="h-3 w-3" /> {total}h total
                            </Badge>
                            <Badge
                              variant="outline"
                              className="gap-1 text-[10px] border-green-500/40 text-green-400"
                            >
                              <Clock className="h-3 w-3" /> {present}h present
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {subjects.map((subject) => {
                          const sub = stats?.subjects.get(subject);
                          if (!sub || sub.t === 0) return null;
                          const sp = Math.round((sub.p / sub.t) * 100);
                          return (
                            <div key={subject} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-muted-foreground truncate">{subject}</span>
                                <span
                                  className={cn(
                                    "font-semibold",
                                    sp >= 75
                                      ? "text-green-400"
                                      : sp >= 50
                                      ? "text-yellow-400"
                                      : "text-red-400"
                                  )}
                                >
                                  {sub.p}h / {sub.t}h · {sp}%
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    sp >= 75
                                      ? "bg-green-500"
                                      : sp >= 50
                                      ? "bg-yellow-500"
                                      : "bg-red-500"
                                  )}
                                  style={{ width: `${sp}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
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
