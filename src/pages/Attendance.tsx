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
  Minus,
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

const DAYS = [
  { id: 1, name: "Monday" },
  { id: 2, name: "Tuesday" },
  { id: 3, name: "Wednesday" },
  { id: 4, name: "Thursday" },
  { id: 5, name: "Friday" },
  { id: 6, name: "Saturday" },
  { id: 7, name: "Sunday" },
];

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
  const [periodCount, setPeriodCount] = useState(6);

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

  // Day whose timetable drives the subjects (defaults to the selected date's weekday)
  const [viewDay, setViewDay] = useState<number>(timetableDayId);
  useEffect(() => setViewDay(timetableDayId), [timetableDayId]);

  const { data: daySlots, isLoading: loadingSlots } = useQuery({
    queryKey: ["timetable-day", selectedBatchId, viewDay],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("timetable")
        .select("slot_id, subject")
        .eq("batch_id", selectedBatchId!)
        .eq("day_id", viewDay)
        .order("slot_id");
      if (error) throw error;
      return (data || [])
        .filter((r) => (r.subject || "").trim() !== "")
        .map((r) => ({ slotId: r.slot_id, subject: r.subject, isOd: false })) as PeriodDef[];
    },
    enabled: !!selectedBatchId,
  });

  // Period count follows the day's timetable, adjustable with +/-
  useEffect(() => {
    if (daySlots) setPeriodCount(Math.max(daySlots.length, 1));
  }, [daySlots]);

  // Period N -> Nth scheduled subject of the day, extra periods become OD
  const periods: PeriodDef[] = useMemo(
    () =>
      Array.from({ length: periodCount }, (_, i) => {
        const s = daySlots?.[i];
        return { slotId: i + 1, subject: s?.subject || "OD", isOd: !s };
      }),
    [daySlots, periodCount]
  );

  // Reset marks when the date / batch changes
  useEffect(() => {
    setPeriodAttendance({});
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
    let maxSlot = 0;
    savedDay.forEach((r: any) => {
      (marks[r.student_id] ||= {})[r.slot_id] = r.status as PeriodStatus;
      maxSlot = Math.max(maxSlot, r.slot_id);
    });
    setPeriodAttendance(marks);
    setPeriodCount((c) => Math.max(c, maxSlot));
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
                    <BookOpen className="h-4 w-4 text-primary-glow" />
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
                    <BarChart3 className="h-4 w-4 text-info-glow" />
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
                    <Trash2 className="h-4 w-4 text-destructive-glow" />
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

          {/* Date + Attendance For */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <CalendarDays className="h-4 w-4 text-success-glow" /> Select Date
              </h3>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full h-11 justify-between rounded-xl" data-readonly-safe="true">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      {format(selectedDate, "EEEE, MMMM d, yyyy")}
                    </span>
                    <ChevronDown className="h-4 w-4 opacity-60" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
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
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-success-glow" /> Attendance For
              </h3>
              <div className="rounded-xl bg-secondary/40 py-4 text-center">
                <p className="text-3xl font-bold text-foreground">{format(selectedDate, "d")}</p>
                <p className="text-sm text-muted-foreground">{format(selectedDate, "EEEE, MMMM yyyy")}</p>
                {isToday && <Badge className="mt-2 bg-success/20 text-success border-0">Today</Badge>}
              </div>
            </div>
          </div>

          {/* Periods counter */}
          <div className="rounded-2xl border border-border/60 bg-card p-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
              <Users className="h-4 w-4 text-success-glow" /> Periods
            </h3>
            <div className="rounded-xl bg-secondary/40 py-4 flex items-center justify-center gap-6">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-full"
                aria-label="Remove period"
                onClick={() => setPeriodCount((c) => Math.max(1, c - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <div className="text-center">
                <p className="text-3xl font-bold text-foreground">{periodCount}</p>
                <p className="text-xs text-muted-foreground">Periods</p>
              </div>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-full"
                aria-label="Add period"
                onClick={() => setPeriodCount((c) => Math.min(12, c + 1))}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Subjects of the day + day picker */}
          <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary-glow" /> Subjects
              </h3>
              <Select value={String(viewDay)} onValueChange={(v) => setViewDay(Number(v))}>
                <SelectTrigger className="h-10 w-[160px] rounded-xl" style={{ fontSize: "16px" }} data-readonly-safe="true">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  {DAYS.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.name}{d.id === timetableDayId ? " (selected date)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {loadingSlots ? (
              <div className="py-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {periods.map((p, i) => (
                  <div
                    key={p.slotId}
                    className={cn(
                      "rounded-xl border p-3",
                      p.isOd ? "border-warning/40 bg-warning/10" : "border-primary/30 bg-background/40"
                    )}
                  >
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Period {i + 1}</p>
                    <p className={cn("text-sm font-semibold truncate", p.isOd ? "text-warning" : "text-foreground")}>
                      {p.subject}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {!loadingSlots && (daySlots || []).length === 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                No timetable for {DAYS.find((d) => d.id === viewDay)?.name} — periods are saved as OD. Set subjects in Timetable.
              </p>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total", value: totalStudents, icon: Users, iconTone: "text-success-glow", tone: "bg-success/10 ring-1 ring-success-glow/25" },
              { label: "Marked", value: markedStudents, icon: UserCheck, iconTone: "text-success-glow", tone: "bg-success/10 ring-1 ring-success-glow/25" },
              { label: "Pending", value: totalStudents - markedStudents, icon: AlertCircle, iconTone: "text-warning-glow", tone: "bg-warning/10 ring-1 ring-warning-glow/25" },
              { label: "Periods", value: periods.length, icon: Clock, iconTone: "text-info-glow", tone: "bg-info/10 ring-1 ring-info-glow/25" },
            ].map((s) => (
              <div key={s.label} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                <div className={cn("p-2.5 rounded-lg", s.tone)}>
                  <s.icon className={cn("h-5 w-5", s.iconTone)} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Student Attendance table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between gap-3">
              <h2 className="font-semibold text-foreground">Student Attendance</h2>
              <Button
                onClick={() => saveAttendance.mutate()}
                disabled={saveAttendance.isPending || markedStudents === 0}
                className="gap-2 rounded-xl bg-success-glow text-success-foreground shadow-lg shadow-success-glow/20 hover:bg-success-glow/90"
              >
                {saveAttendance.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Save Attendance
              </Button>
            </div>

            {students?.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No students in this batch</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-secondary/40 text-muted-foreground">
                      <th className="sticky left-0 z-10 bg-card px-3 py-3 text-left font-medium min-w-[150px]">Student</th>
                      {periods.map((p, i) => (
                        <th key={p.slotId} className="px-1 py-2 text-center font-medium min-w-[52px]">
                          <span className="block">P{i + 1}</span>
                          <span className={cn("block text-[9px] truncate max-w-[60px] mx-auto", p.isOd ? "text-warning" : "text-primary")}>
                            {p.subject}
                          </span>
                        </th>
                      ))}
                      <th className="px-2 py-3 text-center font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {students?.map((student) => (
                      <tr key={student.id} className="hover:bg-secondary/20 transition-colors">
                        <td className="sticky left-0 z-10 bg-card px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-9 w-9 shrink-0 rounded-full bg-success/15 flex items-center justify-center text-sm font-bold text-success">
                              {student.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-foreground truncate max-w-[120px]">{student.full_name}</p>
                              <p className="text-[11px] font-mono text-muted-foreground">{student.roll_number}</p>
                            </div>
                          </div>
                        </td>
                        {periods.map((p) => {
                          const status = periodAttendance[student.id]?.[p.slotId] ?? null;
                          return (
                            <td key={p.slotId} className="px-1 py-2 text-center">
                              <button
                                onClick={() => toggle(student.id, p.slotId)}
                                title={`${p.subject}: tap to cycle Present → Absent → Late`}
                                aria-label={`${student.full_name} ${p.subject}`}
                                className={cn(
                                  "h-9 w-9 rounded-lg inline-flex items-center justify-center transition-all",
                                  status === "present" && "bg-success text-success-foreground shadow-md",
                                  status === "absent" && "bg-destructive text-destructive-foreground shadow-md",
                                  status === "late" && "bg-warning text-warning-foreground shadow-md",
                                  status === null && "bg-secondary hover:bg-secondary/70"
                                )}
                              >
                                {status === "present" && <Check className="h-4 w-4" />}
                                {status === "absent" && <X className="h-4 w-4" />}
                                {status === "late" && <Clock className="h-4 w-4" />}
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-2 py-2">
                          <div className="flex justify-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-success" aria-label="All present" onClick={() => markAll(student.id, "present")}>
                              <UserCheck className="h-4 w-4 text-success-glow" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="All absent" onClick={() => markAll(student.id, "absent")}>
                              <UserX className="h-4 w-4 text-destructive-glow" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Attendance;
