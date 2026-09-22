import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import type { Student } from "@/types/database.types";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  Users,
  UserCheck,
  UserX,
  Clock,
  Trash2,
  BarChart3,
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  Check,
  X,
  AlertCircle,
  BookOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SubjectWiseAttendance } from "@/components/attendance/SubjectWiseAttendance";
import { CircularProgress } from "@/components/attendance/CircularProgress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BatchSelector } from "@/components/BatchSelector";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notifyDbError } from "@/lib/dbErrors";
import { useBatchSubjects } from "@/hooks/useBatchSubjects";

type PeriodStatus = "present" | "absent" | "late" | null;

interface PeriodDef {
  slotId: number;
  subject: string;
  isOd: boolean;
}

interface StudentPeriodAttendance {
  [studentId: string]: Record<number, PeriodStatus>;
}

const nextStatus = (s: PeriodStatus): PeriodStatus =>
  s === null ? "present" : s === "present" ? "absent" : s === "absent" ? "late" : null;

const weight = (s: PeriodStatus) => (s === "present" ? 1 : s === "late" ? 0.5 : 0);

const Attendance = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isTrackingDialogOpen, setIsTrackingDialogOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSubjectWiseOpen, setIsSubjectWiseOpen] = useState(false);
  const [periodAttendance, setPeriodAttendance] = useState<StudentPeriodAttendance>({});
  const [extraPeriods, setExtraPeriods] = useState<PeriodDef[]>([]);
  const [extraOpen, setExtraOpen] = useState(false);
  const [extraSubject, setExtraSubject] = useState<string>("");

  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const weekday = selectedDate.getDay();
  const timetableDayId = weekday === 0 ? 7 : weekday;
  const isSunday = weekday === 0;
  const isToday = dateKey === format(new Date(), "yyyy-MM-dd");

  // Students of the batch
  const { data: students, isLoading: isLoadingStudents } = useQuery({
    queryKey: ["students", selectedBatchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("status", "active")
        .eq("batch_id", selectedBatchId!)
        .order("roll_number");
      if (error) throw error;
      const { sortByRollTail } = await import("@/lib/sortStudents");
      return sortByRollTail(data as Student[]) as Student[];
    },
    enabled: !!selectedBatchId,
  });

  // Subjects configured for the batch (used for extra / OD periods)
  const { data: batchSubjects } = useBatchSubjects(selectedBatchId);

  // The day's timetable — this is what attendance is locked to
  const { data: daySlots, isLoading: loadingSlots } = useQuery({
    queryKey: ["timetable-day", selectedBatchId, timetableDayId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("timetable")
        .select("slot_id, subject")
        .eq("batch_id", selectedBatchId!)
        .eq("day_id", timetableDayId)
        .order("slot_id");
      if (error) throw error;
      return (data || [])
        .filter((r) => (r.subject || "").trim() !== "")
        .map((r) => ({ slotId: r.slot_id, subject: r.subject, isOd: false })) as PeriodDef[];
    },
    enabled: !!selectedBatchId,
  });

  const periods: PeriodDef[] = useMemo(
    () => [...(daySlots || []), ...extraPeriods],
    [daySlots, extraPeriods]
  );

  // Reset marks when the date / batch changes
  useEffect(() => {
    setPeriodAttendance({});
    setExtraPeriods([]);
  }, [dateKey, selectedBatchId]);

  // Existing subject-wise records for the day (so edits reload)
  const { data: savedDay } = useQuery({
    queryKey: ["subject-attendance-day", selectedBatchId, dateKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subject_attendance")
        .select("student_id, slot_id, subject_name, status, is_od")
        .eq("batch_id", selectedBatchId!)
        .eq("date", dateKey);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedBatchId,
  });

  useEffect(() => {
    if (!savedDay?.length) return;
    const marks: StudentPeriodAttendance = {};
    const extras: PeriodDef[] = [];
    const known = new Set((daySlots || []).map((s) => s.slotId));
    savedDay.forEach((r: any) => {
      (marks[r.student_id] ||= {})[r.slot_id] = r.status as PeriodStatus;
      if (!known.has(r.slot_id) && !extras.some((e) => e.slotId === r.slot_id)) {
        extras.push({ slotId: r.slot_id, subject: r.subject_name, isOd: !!r.is_od });
      }
    });
    setPeriodAttendance(marks);
    if (extras.length) setExtraPeriods(extras);
  }, [savedDay, daySlots]);

  // All attendance for overall stats
  const { data: allAttendance } = useQuery({
    queryKey: ["all-attendance", selectedBatchId],
    queryFn: async () => {
      const ids = students?.map((s) => s.id) || [];
      if (!ids.length) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .in("student_id", ids)
        .order("date");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBatchId && !!students,
  });

  const getStudentAttendanceStats = (studentId: string) => {
    if (!allAttendance) return { totalHours: 0, presentHours: 0, percentage: 0 };
    const rows = allAttendance.filter((a) => a.student_id === studentId);
    const totalHours = rows.reduce((sum, r: any) => sum + (Number(r.total_hours) || 1), 0);
    const presentHours = rows.reduce((sum, r: any) => {
      const stored = Number(r.hours_present || 0);
      if (stored > 0) return sum + stored;
      if (r.status === "present") return sum + 1;
      if (r.status === "late") return sum + 0.5;
      return sum;
    }, 0);
    return {
      totalHours,
      presentHours,
      percentage: totalHours > 0 ? (presentHours / totalHours) * 100 : 0,
    };
  };

  const toggle = (studentId: string, slotId: number) =>
    setPeriodAttendance((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), [slotId]: nextStatus(prev[studentId]?.[slotId] ?? null) },
    }));

  const markAll = (studentId: string, status: PeriodStatus) =>
    setPeriodAttendance((prev) => ({
      ...prev,
      [studentId]: periods.reduce((acc, p) => ({ ...acc, [p.slotId]: status }), {} as Record<number, PeriodStatus>),
    }));

  const markColumn = (slotId: number, status: PeriodStatus) =>
    setPeriodAttendance((prev) => {
      const next = { ...prev };
      (students || []).forEach((s) => {
        next[s.id] = { ...(next[s.id] || {}), [slotId]: status };
      });
      return next;
    });

  const countFor = (studentId: string, status: PeriodStatus) =>
    periods.filter((p) => (periodAttendance[studentId]?.[p.slotId] ?? null) === status).length;

  const addExtraPeriod = () => {
    if (!extraSubject) return;
    const maxSlot = Math.max(0, ...periods.map((p) => p.slotId));
    setExtraPeriods((prev) => [
      ...prev,
      { slotId: maxSlot + 1, subject: extraSubject, isOd: extraSubject === "OD" },
    ]);
    setExtraSubject("");
    setExtraOpen(false);
  };

  const saveAttendance = useMutation({
    mutationFn: async () => {
      if (!periods.length) throw new Error("No periods scheduled for this day");

      // 1) subject-wise rows — replace the day for this batch
      const subjectRows: any[] = [];
      (students || []).forEach((s) => {
        periods.forEach((p) => {
          const status = periodAttendance[s.id]?.[p.slotId] ?? null;
          if (!status) return;
          subjectRows.push({
            batch_id: selectedBatchId,
            student_id: s.id,
            date: dateKey,
            slot_id: p.slotId,
            subject_name: p.subject,
            is_od: p.isOd,
            status,
          });
        });
      });

      const { error: delErr } = await supabase
        .from("subject_attendance")
        .delete()
        .eq("batch_id", selectedBatchId!)
        .eq("date", dateKey);
      if (delErr) throw delErr;

      if (subjectRows.length) {
        const { error: insErr } = await supabase.from("subject_attendance").insert(subjectRows);
        if (insErr) throw insErr;
      }

      // 2) aggregate daily attendance (hours based)
      for (const s of students || []) {
        const marked = periods.filter((p) => (periodAttendance[s.id]?.[p.slotId] ?? null) !== null);
        if (!marked.length) continue;
        const hoursPresent = marked.reduce(
          (sum, p) => sum + weight(periodAttendance[s.id]?.[p.slotId] ?? null),
          0
        );
        const totalHours = marked.length;
        const status: "present" | "absent" | "late" =
          hoursPresent === totalHours ? "present" : hoursPresent === 0 ? "absent" : "late";

        const { error } = await supabase.from("attendance").upsert(
          {
            student_id: s.id,
            date: dateKey,
            status,
            hours_present: hoursPresent,
            total_hours: totalHours,
          },
          { onConflict: "student_id,date" }
        );
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["all-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-day"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-matrix"] });
      toast({
        title: "Attendance saved",
        description: `${format(selectedDate, "EEEE, MMMM d")} • ${periods.length} periods recorded subject-wise.`,
      });
    },
    onError: (error) => notifyDbError(error, "save attendance"),
  });

  const deleteAllAttendance = useMutation({
    mutationFn: async () => {
      const ids = students?.map((s) => s.id) || [];
      if (!ids.length) return;
      const { error } = await supabase.from("attendance").delete().in("student_id", ids);
      if (error) throw error;
      const { error: e2 } = await supabase
        .from("subject_attendance")
        .delete()
        .eq("batch_id", selectedBatchId!);
      if (e2) throw e2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-day"] });
      queryClient.invalidateQueries({ queryKey: ["subject-attendance-matrix"] });
      toast({ title: "Cleared", description: `All attendance for ${selectedBatchName} deleted.` });
    },
    onError: (error) => notifyDbError(error, "delete attendance data"),
  });

  const totalStudents = students?.length || 0;
  const markedStudents = (students || []).filter((s) =>
    periods.some((p) => (periodAttendance[s.id]?.[p.slotId] ?? null) !== null)
  ).length;

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setPeriodAttendance({});
    setExtraPeriods([]);
  };

  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Attendance Management</h1>
                <p className="text-muted-foreground mt-2">Select a batch to manage attendance</p>
              </div>
              <BatchSelector
                onSelectBatch={handleSelectBatch}
                title="Select Batch"
                description="Choose a batch to view and manage attendance"
              />
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  if (isLoadingStudents) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="w-full px-2 sm:px-4 py-4 sm:py-6 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-5"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedBatchId(null)}
                aria-label="Back to batch list"
                className="shrink-0"
                data-readonly-safe="true"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{selectedBatchName} Attendance</h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Locked to today's timetable — mark once, tracked subject-wise
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Dialog open={isSubjectWiseOpen} onOpenChange={setIsSubjectWiseOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-primary/30 text-primary hover:bg-primary/10"
                    data-readonly-safe="true"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Subject-wise</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-5xl w-[97vw] max-h-[92vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Subject-wise Attendance — {selectedBatchName}</DialogTitle>
                    <DialogDescription>Percentage per subject for every student</DialogDescription>
                  </DialogHeader>
                  {students && (
                    <SubjectWiseAttendance
                      batchId={selectedBatchId}
                      batchName={selectedBatchName}
                      students={students}
                    />
                  )}
                </DialogContent>
              </Dialog>

              <Dialog open={isTrackingDialogOpen} onOpenChange={setIsTrackingDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2" data-readonly-safe="true">
                    <BarChart3 className="h-4 w-4" />
                    <span className="hidden sm:inline">Overall</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl w-[97vw] max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Overall Attendance — {selectedBatchName}</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 md:grid-cols-2 mt-4">
                    {students?.map((student) => {
                      const stats = getStudentAttendanceStats(student.id);
                      return (
                        <div
                          key={student.id}
                          className="flex items-center gap-4 p-4 border border-border rounded-xl bg-secondary/30"
                        >
                          <CircularProgress percentage={stats.percentage} size={70} />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-foreground truncate">{student.full_name}</p>
                            <p className="text-xs font-mono text-muted-foreground">{student.roll_number}</p>
                            <div className="mt-1.5 flex gap-3 text-xs">
                              <span className="text-muted-foreground">
                                Total: <span className="text-foreground font-medium">{stats.totalHours} hrs</span>
                              </span>
                              <span className="text-muted-foreground">
                                Present: <span className="text-success font-medium">{stats.presentHours} hrs</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </DialogContent>
              </Dialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Delete All</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete All Attendance?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes daily and subject-wise attendance for {selectedBatchName}.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => deleteAllAttendance.mutate()}>Delete All</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Day banner */}
          <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-r from-primary/15 via-accent/10 to-transparent p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Attendance for</p>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  {format(selectedDate, "EEEE, MMMM d, yyyy")}
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {isToday && <Badge className="bg-success/20 text-success border-0">Today</Badge>}
                  <Badge variant="secondary" className="gap-1">
                    <Clock className="h-3 w-3" /> Day {timetableDayId} timetable
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <BookOpen className="h-3 w-3" /> {periods.length} periods
                  </Badge>
                </div>
              </div>

              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-11 gap-2 rounded-xl" data-readonly-safe="true">
                    <CalendarDays className="h-4 w-4" />
                    Change date
                    <ChevronDown className="h-4 w-4 opacity-60" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(d) => {
                      if (d) setSelectedDate(d);
                      setIsCalendarOpen(false);
                    }}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Period strip */}
          <div className="rounded-2xl border border-border/60 bg-card p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Today's periods
              </h3>
              <Dialog open={extraOpen} onOpenChange={setExtraOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
                    <Plus className="h-4 w-4" /> Extra period
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-sm w-[92vw] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle>Add an extra period</DialogTitle>
                    <DialogDescription>Choose which subject this extra hour belongs to.</DialogDescription>
                  </DialogHeader>
                  <Select value={extraSubject} onValueChange={setExtraSubject}>
                    <SelectTrigger className="h-11 rounded-xl" style={{ fontSize: "16px" }}>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      {(batchSubjects || []).map((s) => (
                        <SelectItem key={s.id} value={s.name}>
                          {s.name}
                        </SelectItem>
                      ))}
                      <SelectItem value="OD">OD (On Duty)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={addExtraPeriod} disabled={!extraSubject} className="rounded-xl w-full">
                    Add period
                  </Button>
                </DialogContent>
              </Dialog>
            </div>

            {loadingSlots ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : periods.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/60 p-6 text-center">
                <BookOpen className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="font-medium text-foreground">
                  {isSunday ? "No classes scheduled on Sunday" : "No timetable for this day"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Set the subjects in Timetable → Day {timetableDayId}, or add an extra period.
                </p>
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {periods.map((p, i) => (
                  <div
                    key={p.slotId}
                    className={cn(
                      "shrink-0 rounded-xl border px-3 py-2 min-w-[110px]",
                      p.isOd
                        ? "border-warning/40 bg-warning/10"
                        : "border-primary/25 bg-gradient-to-br from-primary/10 to-transparent"
                    )}
                  >
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">P{i + 1}</p>
                    <p className="text-sm font-semibold text-foreground truncate">{p.subject}</p>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        onClick={() => markColumn(p.slotId, "present")}
                        className="flex-1 h-6 rounded-md bg-success/20 text-success text-[10px] font-semibold hover:bg-success/30"
                      >
                        All P
                      </button>
                      <button
                        onClick={() => markColumn(p.slotId, "absent")}
                        className="flex-1 h-6 rounded-md bg-destructive/20 text-destructive text-[10px] font-semibold hover:bg-destructive/30"
                      >
                        All A
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total", value: totalStudents, icon: Users, tone: "text-primary bg-primary/10" },
              { label: "Marked", value: markedStudents, icon: UserCheck, tone: "text-success bg-success/10" },
              {
                label: "Pending",
                value: totalStudents - markedStudents,
                icon: AlertCircle,
                tone: "text-warning bg-warning/10",
              },
              { label: "Periods", value: periods.length, icon: Clock, tone: "text-info bg-info/10" },
            ].map((s) => (
              <div key={s.label} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                <div className={cn("p-2.5 rounded-lg", s.tone)}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Marking list */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between gap-3">
              <h2 className="font-semibold text-foreground">Mark Attendance</h2>
              <Button
                onClick={() => saveAttendance.mutate()}
                disabled={saveAttendance.isPending || markedStudents === 0}
                className="gap-2 rounded-xl"
              >
                {saveAttendance.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Save
              </Button>
            </div>

            <div className="divide-y divide-border">
              {students?.length === 0 ? (
                <div className="p-10 text-center text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No students in this batch</p>
                </div>
              ) : (
                <AnimatePresence>
                  {students?.map((student, idx) => {
                    const present = countFor(student.id, "present");
                    const late = countFor(student.id, "late");
                    const absent = countFor(student.id, "absent");
                    return (
                      <motion.div
                        key={student.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.025 }}
                        className="p-3 sm:p-4 hover:bg-secondary/20 transition-colors space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 flex items-center justify-center text-sm font-bold text-primary">
                              {student.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-foreground truncate">{student.full_name}</p>
                              <p className="text-xs font-mono text-muted-foreground">{student.roll_number}</p>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Badge variant="outline" className="text-[10px] text-success border-success/30">
                              {present}P
                            </Badge>
                            {late > 0 && (
                              <Badge variant="outline" className="text-[10px] text-warning border-warning/30">
                                {late}L
                              </Badge>
                            )}
                            {absent > 0 && (
                              <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30">
                                {absent}A
                              </Badge>
                            )}
                          </div>
                        </div>

                        {periods.length > 0 && (
                          <>
                            <div className="flex flex-wrap gap-2">
                              {periods.map((p, i) => {
                                const status = periodAttendance[student.id]?.[p.slotId] ?? null;
                                return (
                                  <button
                                    key={p.slotId}
                                    onClick={() => toggle(student.id, p.slotId)}
                                    title={p.subject}
                                    className={cn(
                                      "h-12 min-w-[68px] px-2 rounded-xl flex flex-col items-center justify-center transition-all border",
                                      status === "present" && "bg-success text-success-foreground border-transparent",
                                      status === "absent" && "bg-destructive text-destructive-foreground border-transparent",
                                      status === "late" && "bg-warning text-warning-foreground border-transparent",
                                      status === null &&
                                        "bg-secondary/60 border-border text-muted-foreground hover:border-primary/50"
                                    )}
                                  >
                                    <span className="text-[9px] uppercase tracking-wider opacity-80">P{i + 1}</span>
                                    <span className="text-[11px] font-semibold truncate max-w-[62px]">
                                      {p.subject}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAll(student.id, "present")}
                                className="flex-1 text-success border-success/30 hover:bg-success/10"
                              >
                                <Check className="h-3 w-3 mr-1" /> All Present
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAll(student.id, "absent")}
                                className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                              >
                                <UserX className="h-3 w-3 mr-1" /> All Absent
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAll(student.id, null)}
                                className="text-muted-foreground"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Attendance;
