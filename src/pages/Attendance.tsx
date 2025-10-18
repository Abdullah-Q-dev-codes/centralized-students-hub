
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
import { motion } from "framer-motion";
import { 
  Loader2, 
  Users, 
  UserCheck, 
  UserX, 
  Clock,
  Trash2,
  BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CircularProgress } from "@/components/attendance/CircularProgress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

const Attendance = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isTrackingDialogOpen, setIsTrackingDialogOpen] = useState(false);
  
  // Fetch students
  const { data: students, isLoading: isLoadingStudents } = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('status', 'active')
        .order('full_name');
      
      if (error) throw error;
      return data as Student[];
    },
  });

  // Fetch attendance for selected date
  const { data: attendance, isLoading: isLoadingAttendance } = useQuery({
    queryKey: ['attendance', format(selectedDate, 'yyyy-MM-dd')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', format(selectedDate, 'yyyy-MM-dd'));
      
      if (error) throw error;
      return data;
    },
  });

  // Fetch all attendance records for tracking
  const { data: allAttendance } = useQuery({
    queryKey: ['all-attendance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .order('date');
      
      if (error) throw error;
      return data;
    },
  });

  // Calculate attendance statistics for each student
  const getStudentAttendanceStats = (studentId: string) => {
    if (!allAttendance) return { totalDays: 0, presentDays: 0, percentage: 0 };

    const studentRecords = allAttendance.filter(a => a.student_id === studentId);
    const totalDays = new Set(allAttendance.map(a => a.date)).size;
    const presentDays = studentRecords.filter(a => a.status === 'present').length;
    const percentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;

    return { totalDays, presentDays, percentage };
  };

  // Mark attendance mutation
  const markAttendance = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string; status: 'present' | 'absent' | 'late' }) => {
      const { error } = await supabase
        .from('attendance')
        .upsert(
          {
            student_id: studentId,
            date: format(selectedDate, 'yyyy-MM-dd'),
            status
          },
          {
            onConflict: 'student_id,date'
          }
        );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['all-attendance'] });
      toast({
        title: "Success",
        description: "Attendance marked successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to mark attendance",
        variant: "destructive",
      });
      console.error('Error marking attendance:', error);
    },
  });

  // Delete all attendance mutation
  const deleteAllAttendance = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('attendance')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all records

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['all-attendance'] });
      toast({
        title: "Success",
        description: "All attendance data deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete attendance data",
        variant: "destructive",
      });
      console.error('Error deleting attendance:', error);
    },
  });

  const getAttendanceStatus = (studentId: string) => {
    const record = attendance?.find(a => a.student_id === studentId);
    return record?.status || '';
  };

  const handleAttendanceClick = (studentId: string) => {
    const currentStatus = getAttendanceStatus(studentId);
    let newStatus: 'present' | 'absent' | 'late';

    // Cycle through the statuses: '' -> present -> absent -> late -> ''
    switch (currentStatus) {
      case '':
        newStatus = 'present';
        break;
      case 'present':
        newStatus = 'absent';
        break;
      case 'absent':
        newStatus = 'late';
        break;
      case 'late':
        // This would reset, but since we have to choose a status, we'll go back to present
        newStatus = 'present';
        break;
      default:
        newStatus = 'present';
    }

    markAttendance.mutate({ studentId, status: newStatus });
  };

  // Calculate statistics
  const totalStudents = students?.length || 0;
  const presentStudents = attendance?.filter(a => a.status === 'present').length || 0;
  const absentStudents = attendance?.filter(a => a.status === 'absent').length || 0;
  const lateStudents = attendance?.filter(a => a.status === 'late').length || 0;

  const statsCards = [
    { title: "Total Students", value: totalStudents, icon: Users, color: "bg-primary/10" },
    { title: "Present", value: presentStudents, icon: UserCheck, color: "bg-green-500/10" },
    { title: "Absent", value: absentStudents, icon: UserX, color: "bg-red-500/10" },
    { title: "Late", value: lateStudents, icon: Clock, color: "bg-yellow-500/10" },
  ];

  // Get color for attendance status
  const getAttendanceStatusColor = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-green-500 hover:bg-green-600';
      case 'absent':
        return 'bg-red-500 hover:bg-red-600';
      case 'late':
        return 'bg-yellow-500 hover:bg-yellow-600';
      default:
        return 'bg-gray-400 hover:bg-gray-500';
    }
  };

  if (isLoadingStudents) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Attendance Tracking</h1>
                <p className="text-muted-foreground mt-2">Mark and manage student attendance</p>
              </div>
              <div className="flex gap-3">
                <Dialog open={isTrackingDialogOpen} onOpenChange={setIsTrackingDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Track Attendance
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Track Student Attendance</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 mt-4">
                      {students?.map((student) => {
                        const stats = getStudentAttendanceStats(student.id);
                        return (
                          <div
                            key={student.id}
                            className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card/50"
                          >
                            <CircularProgress percentage={stats.percentage} size={80} />
                            <div className="flex-1">
                              <p className="font-medium text-foreground">{student.full_name}</p>
                              <p className="text-sm text-muted-foreground">Roll: {student.roll_number}</p>
                              <div className="mt-2 space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  Working Days: <span className="font-medium text-foreground">{stats.totalDays}</span>
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Present Days: <span className="font-medium text-foreground">{stats.presentDays}</span>
                                </p>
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
                    <Button variant="destructive" className="gap-2">
                      <Trash2 className="h-4 w-4" />
                      Delete All Data
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete all attendance records for all students.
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

            <div className="grid gap-8 md:grid-cols-[300px,1fr]">
              <div className="space-y-6">
                <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    className="rounded-md border"
                  />
                </div>

                <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                  <h3 className="font-medium mb-4">Statistics</h3>
                  <div className="grid gap-4">
                    {statsCards.map((stat) => (
                      <div key={stat.title} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                        <div className={`p-2 rounded-md ${stat.color}`}>
                          <stat.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">{stat.title}</p>
                          <p className="font-medium">{stat.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <h2 className="text-xl font-semibold text-foreground mb-4">
                  Attendance for {format(selectedDate, 'MMMM d, yyyy')}
                </h2>
                <div className="space-y-4">
                  {students?.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg hover:border-primary/50 transition-colors bg-card/50"
                    >
                      <div>
                        <p className="font-medium text-foreground">{student.full_name}</p>
                        <p className="text-sm text-muted-foreground">ID: {student.roll_number}</p>
                      </div>
                      <button
                        onClick={() => handleAttendanceClick(student.id)}
                        className={cn(
                          "w-10 h-10 rounded-full transition-colors flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background focus:ring-primary",
                          getAttendanceStatusColor(getAttendanceStatus(student.id))
                        )}
                        aria-label={`Mark ${student.full_name} as ${getAttendanceStatus(student.id) || 'unmarked'}`}
                      >
                        {getAttendanceStatus(student.id) === 'present' && (
                          <UserCheck className="h-5 w-5 text-white" />
                        )}
                        {getAttendanceStatus(student.id) === 'absent' && (
                          <UserX className="h-5 w-5 text-white" />
                        )}
                        {getAttendanceStatus(student.id) === 'late' && (
                          <Clock className="h-5 w-5 text-white" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Attendance;
