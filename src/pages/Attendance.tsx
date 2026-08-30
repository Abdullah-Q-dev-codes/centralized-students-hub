import { useState } from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import {
  useQuery, 
  useMutation, 
  useQueryClient
} from "@tanstack/react-query";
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
  Plus,
  Minus,
  Check,
  X,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BookOpen } from "lucide-react";
import { SubjectWiseAttendance } from "@/components/attendance/SubjectWiseAttendance";
import { CircularProgress } from "@/components/attendance/CircularProgress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BatchSelector } from "@/components/BatchSelector";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { notifyDbError } from "@/lib/dbErrors";

// Period attendance type for each student (3 states + null)
type PeriodStatus = 'present' | 'absent' | 'late' | null;

interface StudentPeriodAttendance {
  [studentId: string]: PeriodStatus[];
}

const Attendance = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isTrackingDialogOpen, setIsTrackingDialogOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSubjectWiseOpen, setIsSubjectWiseOpen] = useState(false);
  const [periodCount, setPeriodCount] = useState(6);
  const [periodAttendance, setPeriodAttendance] = useState<StudentPeriodAttendance>({});
  
  // Fetch students for selected batch
  const { data: students, isLoading: isLoadingStudents } = useQuery({
    queryKey: ['students', selectedBatchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('status', 'active')
        .eq('batch_id', selectedBatchId!)
        .order('roll_number');
      
      if (error) throw error;
      const { sortByRollTail } = await import('@/lib/sortStudents');
      return sortByRollTail(data as Student[]) as Student[];
    },
    enabled: !!selectedBatchId,
  });

  // Fetch attendance for selected date and batch students
  const { data: attendance, isLoading: isLoadingAttendance } = useQuery({
    queryKey: ['attendance', format(selectedDate, 'yyyy-MM-dd'), selectedBatchId],
    queryFn: async () => {
      const studentIds = students?.map(s => s.id) || [];
      if (studentIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', format(selectedDate, 'yyyy-MM-dd'))
        .in('student_id', studentIds);
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBatchId && !!students,
  });

  // Fetch all attendance records for tracking (for selected batch)
  const { data: allAttendance } = useQuery({
    queryKey: ['all-attendance', selectedBatchId],
    queryFn: async () => {
      const studentIds = students?.map(s => s.id) || [];
      if (studentIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .in('student_id', studentIds)
        .order('date');
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBatchId && !!students,
  });

  // Calculate attendance statistics for each student
  const getStudentAttendanceStats = (studentId: string) => {
    if (!allAttendance) return { totalHours: 0, presentHours: 0, percentage: 0 };

    const studentRecords = allAttendance.filter(a => a.student_id === studentId);
    const totalHours = studentRecords.reduce((sum, record: any) => {
      const stored = Number(record.total_hours || 0);
      return sum + (stored > 0 ? stored : 1);
    }, 0);
    const presentHours = studentRecords.reduce((sum, record: any) => {
      const stored = Number(record.hours_present || 0);
      if (stored > 0) return sum + stored;
      if (record.status === 'present') return sum + 1;
      if (record.status === 'late') return sum + 0.5;
      return sum;
    }, 0);
    const percentage = totalHours > 0 ? (presentHours / totalHours) * 100 : 0;

    return { totalHours, presentHours, percentage };
  };

  // Initialize period attendance for students when they load
  const initializePeriodAttendance = () => {
    if (!students) return;
    const initial: StudentPeriodAttendance = {};
    students.forEach(student => {
      if (!periodAttendance[student.id]) {
        initial[student.id] = Array(periodCount).fill(null);
      } else {
        // Adjust array length if period count changed
        const current = periodAttendance[student.id];
        if (current.length < periodCount) {
          initial[student.id] = [...current, ...Array(periodCount - current.length).fill(null)];
        } else if (current.length > periodCount) {
          initial[student.id] = current.slice(0, periodCount);
        } else {
          initial[student.id] = current;
        }
      }
    });
    if (Object.keys(initial).length > 0) {
      setPeriodAttendance(prev => ({ ...prev, ...initial }));
    }
  };

  // Toggle period attendance for a student (3-tap: present → absent → late → null)
  const togglePeriodAttendance = (studentId: string, periodIndex: number) => {
    setPeriodAttendance(prev => {
      const current = prev[studentId] || Array(periodCount).fill(null);
      const newStatus: PeriodStatus = 
        current[periodIndex] === null ? 'present' :
        current[periodIndex] === 'present' ? 'absent' :
        current[periodIndex] === 'absent' ? 'late' : null;
      
      const updated = [...current];
      updated[periodIndex] = newStatus;
      return { ...prev, [studentId]: updated };
    });
  };

  // Mark all periods as present for a student
  const markAllPresent = (studentId: string) => {
    setPeriodAttendance(prev => ({
      ...prev,
      [studentId]: Array(periodCount).fill('present')
    }));
  };

  // Mark all periods as absent for a student
  const markAllAbsent = (studentId: string) => {
    setPeriodAttendance(prev => ({
      ...prev,
      [studentId]: Array(periodCount).fill('absent')
    }));
  };

  // Calculate present periods for a student
  const getPresentPeriods = (studentId: string): number => {
    const periods = periodAttendance[studentId] || [];
    return periods.filter(p => p === 'present').length;
  };

  // Calculate late periods for a student
  const getLatePeriods = (studentId: string): number => {
    const periods = periodAttendance[studentId] || [];
    return periods.filter(p => p === 'late').length;
  };

  // Save attendance mutation
  const saveAttendance = useMutation({
    mutationFn: async () => {
      const records = Object.entries(periodAttendance).map(([studentId, periods]) => {
        const presentCount = periods.filter(p => p === 'present').length;
        const lateCount = periods.filter(p => p === 'late').length;
        const totalMarked = periods.filter(p => p !== null).length;
        
        const hoursPresent = presentCount + lateCount * 0.5;
        const totalHours = periods.length;
        
        // Determine overall status based on periods
        let status: 'present' | 'absent' | 'late' = 'absent';
        if (presentCount === totalMarked && totalMarked > 0) {
          status = 'present';
        } else if (lateCount > 0 && presentCount === 0) {
          status = 'late';
        } else if (presentCount > 0 || lateCount > 0) {
          status = 'late'; // Mixed or partial
        }
        
        return {
          student_id: studentId,
          date: format(selectedDate, 'yyyy-MM-dd'),
          status,
          hours_present: hoursPresent,
          total_hours: totalHours,
        };
      });

      for (const record of records) {
        const { error } = await supabase
          .from('attendance')
          .upsert(record, { onConflict: 'student_id,date' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['all-attendance'] });
      toast({
        title: "Attendance Saved",
        description: `Attendance for ${format(selectedDate, 'MMMM d, yyyy')} saved successfully`,
      });
    },
    onError: (error) => {
      notifyDbError(error, "save attendance");
      console.error('Error saving attendance:', error);
    },
  });

  // Delete all attendance mutation for selected batch
  const deleteAllAttendance = useMutation({
    mutationFn: async () => {
      const studentIds = students?.map(s => s.id) || [];
      if (studentIds.length === 0) return;
      
      const { error } = await supabase
        .from('attendance')
        .delete()
        .in('student_id', studentIds);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['all-attendance'] });
      toast({
        title: "Success",
        description: `All attendance data for ${selectedBatchName} deleted successfully`,
      });
    },
    onError: (error) => {
      notifyDbError(error, "delete attendance data");
      console.error('Error deleting attendance:', error);
    },
  });

  // Calculate statistics
  const totalStudents = students?.length || 0;
  const markedStudents = Object.keys(periodAttendance).filter(
    id => periodAttendance[id]?.some(p => p !== null)
  ).length;

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setPeriodAttendance({});
  };

  // Initialize when students load
  if (students && Object.keys(periodAttendance).length === 0) {
    initializePeriodAttendance();
  }

  // Show batch selector if no batch selected
  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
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

  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="min-h-screen bg-background">
      <div className="w-full px-2 sm:px-4 py-4 sm:py-6 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setSelectedBatchId(null)}
                className="shrink-0"
                data-readonly-safe="true"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                  {selectedBatchName} Attendance
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Mark attendance for {periodCount} periods
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Dialog open={isSubjectWiseOpen} onOpenChange={setIsSubjectWiseOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 border-primary/30 text-primary hover:bg-primary/10" data-readonly-safe="true">
                    <BookOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Subject-wise</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl w-[96vw] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Subject-wise Attendance - {selectedBatchName}</DialogTitle>
                  </DialogHeader>
                  {students && (
                    <SubjectWiseAttendance
                      batchId={selectedBatchId!}
                      batchName={selectedBatchName}
                      students={students}
                      selectedDate={selectedDate}
                    />
                  )}
                </DialogContent>
              </Dialog>

              <Dialog open={isTrackingDialogOpen} onOpenChange={setIsTrackingDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2" data-readonly-safe="true">
                    <BarChart3 className="h-4 w-4" />
                    <span className="hidden sm:inline">Overall Attendance</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Overall Attendance - {selectedBatchName}</DialogTitle>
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
                            <p className="text-xs text-muted-foreground">Roll: {student.roll_number}</p>
                            <div className="mt-1.5 flex gap-3 text-xs">
                              <span className="text-muted-foreground">
                                Total hours: <span className="text-foreground font-medium">{stats.totalHours}</span>
                              </span>
                              <span className="text-muted-foreground">
                                Hours present: <span className="text-green-500 font-medium">{stats.presentHours}</span>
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
                      This will permanently delete all attendance records for {selectedBatchName}. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => deleteAllAttendance.mutate()}>
                      Delete All
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Top Section - Date Selection & Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Calendar Dropdown */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <CalendarDays className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Select Date</h3>
              </div>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-between text-left font-normal h-12"
                    data-readonly-safe="true"
                  >
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDate(date);
                        setPeriodAttendance({});
                      }
                      setIsCalendarOpen(false);
                    }}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Current Date Display */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Attendance For</h3>
              </div>
              <div className="bg-secondary/50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-foreground">
                  {format(selectedDate, 'd')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(selectedDate, 'MMMM yyyy')}
                </p>
                {isToday && (
                  <Badge variant="secondary" className="mt-2 bg-green-500/20 text-green-400 border-0">
                    Today
                  </Badge>
                )}
              </div>
            </div>

            {/* Period Controls */}
            <div className="bg-card border border-border rounded-2xl p-5 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <Users className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Periods</h3>
              </div>
              <div className="flex items-center justify-center gap-4 bg-secondary/50 rounded-xl p-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPeriodCount(prev => Math.max(1, prev - 1))}
                  disabled={periodCount <= 1}
                  className="h-10 w-10 rounded-full"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <div className="text-center min-w-[60px]">
                  <p className="text-3xl font-bold text-foreground">{periodCount}</p>
                  <p className="text-xs text-muted-foreground">Periods</p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPeriodCount(prev => Math.min(10, prev + 1))}
                  disabled={periodCount >= 10}
                  className="h-10 w-10 rounded-full"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-xl font-bold text-foreground">{totalStudents}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-green-500/10">
                <UserCheck className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Marked</p>
                <p className="text-xl font-bold text-foreground">{markedStudents}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-yellow-500/10">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pending</p>
                <p className="text-xl font-bold text-foreground">{totalStudents - markedStudents}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-500/10">
                <Clock className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Periods</p>
                <p className="text-xl font-bold text-foreground">{periodCount}</p>
              </div>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="font-semibold text-foreground">
                Student Attendance
              </h2>
              <Button 
                onClick={() => saveAttendance.mutate()}
                disabled={saveAttendance.isPending || markedStudents === 0}
                className="gap-2"
              >
                {saveAttendance.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Save Attendance
              </Button>
            </div>

            {/* Table Header */}
            <div className="hidden sm:grid grid-cols-[2fr,repeat(var(--period-count),1fr),auto] gap-2 p-4 bg-secondary/30 border-b border-border text-sm font-medium text-muted-foreground"
                 style={{ '--period-count': periodCount } as React.CSSProperties}>
              <div>Student</div>
              {Array.from({ length: periodCount }, (_, i) => (
                <div key={i} className="text-center">P{i + 1}</div>
              ))}
              <div className="w-24 text-center">Actions</div>
            </div>

            <div className="min-h-[400px]">
              <div className="divide-y divide-border">
                {students?.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No students in this batch</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {students?.map((student, idx) => {
                      const periods = periodAttendance[student.id] || Array(periodCount).fill(null);
                      const presentCount = getPresentPeriods(student.id);
                      const lateCount = getLatePeriods(student.id);
                      
                      return (
                        <motion.div
                          key={student.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className="p-3 sm:p-4 hover:bg-secondary/20 transition-colors"
                        >
                          {/* Mobile View */}
                          <div className="sm:hidden space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-foreground">{student.full_name}</p>
                                <p className="text-xs text-muted-foreground">Roll: {student.roll_number}</p>
                              </div>
                              <div className="flex gap-1">
                                <Badge variant="outline" className="text-xs text-green-500">
                                  {presentCount}P
                                </Badge>
                                {lateCount > 0 && (
                                  <Badge variant="outline" className="text-xs text-yellow-500">
                                    {lateCount}L
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {periods.map((status, periodIdx) => (
                                <button
                                  key={periodIdx}
                                  onClick={() => togglePeriodAttendance(student.id, periodIdx)}
                                  className={cn(
                                    "h-10 w-10 rounded-lg flex items-center justify-center text-xs font-medium transition-all",
                                    status === 'present' && "bg-green-500 text-white",
                                    status === 'absent' && "bg-red-500 text-white",
                                    status === 'late' && "bg-yellow-500 text-white",
                                    status === null && "bg-secondary border border-border text-muted-foreground hover:border-primary/50"
                                  )}
                                >
                                  P{periodIdx + 1}
                                </button>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAllPresent(student.id)}
                                className="flex-1 text-green-500 border-green-500/30 hover:bg-green-500/10"
                              >
                                <Check className="h-3 w-3 mr-1" />
                                All Present
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAllAbsent(student.id)}
                                className="flex-1 text-red-500 border-red-500/30 hover:bg-red-500/10"
                              >
                                <X className="h-3 w-3 mr-1" />
                                All Absent
                              </Button>
                            </div>
                          </div>

                          {/* Desktop View */}
                          <div className="hidden sm:grid gap-2 items-center"
                               style={{ gridTemplateColumns: `2fr repeat(${periodCount}, 1fr) auto` }}>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                                {student.full_name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{student.full_name}</p>
                                <p className="text-xs text-muted-foreground">{student.roll_number}</p>
                              </div>
                            </div>
                            
                            {periods.map((status, periodIdx) => (
                              <div key={periodIdx} className="flex justify-center">
                                <button
                                  onClick={() => togglePeriodAttendance(student.id, periodIdx)}
                                  className={cn(
                                    "h-9 w-9 rounded-lg flex items-center justify-center transition-all",
                                    status === 'present' && "bg-green-500 text-white shadow-lg shadow-green-500/20",
                                    status === 'absent' && "bg-red-500 text-white shadow-lg shadow-red-500/20",
                                    status === 'late' && "bg-yellow-500 text-white shadow-lg shadow-yellow-500/20",
                                    status === null && "bg-secondary border border-border hover:border-primary/50 hover:bg-secondary/80"
                                  )}
                                >
                                  {status === 'present' && <Check className="h-4 w-4" />}
                                  {status === 'absent' && <X className="h-4 w-4" />}
                                  {status === 'late' && <Clock className="h-4 w-4" />}
                                </button>
                              </div>
                            ))}
                            
                            <div className="w-24 flex justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => markAllPresent(student.id)}
                                className="h-8 w-8 text-green-500 hover:text-green-400 hover:bg-green-500/10"
                              >
                                <UserCheck className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => markAllAbsent(student.id)}
                                className="h-8 w-8 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Attendance;
