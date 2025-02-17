
import { useState } from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import type { Student } from "@/types/database.types";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

const Attendance = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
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

  const getAttendanceStatus = (studentId: string) => {
    const record = attendance?.find(a => a.student_id === studentId);
    return record?.status || '';
  };

  if (isLoadingStudents) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-semibold text-gray-900">Attendance Tracking</h1>
              <p className="text-gray-500 mt-2">Mark and manage student attendance</p>
            </div>

            <div className="grid gap-8 md:grid-cols-[300px,1fr]">
              <div className="bg-white p-4 rounded-xl shadow-sm">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  className="rounded-md border"
                />
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm">
                <h2 className="text-xl font-semibold mb-4">
                  Attendance for {format(selectedDate, 'MMMM d, yyyy')}
                </h2>
                <div className="space-y-4">
                  {students?.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:border-primary/50 transition-colors"
                    >
                      <div>
                        <p className="font-medium">{student.full_name}</p>
                        <p className="text-sm text-gray-500">ID: {student.roll_number}</p>
                      </div>
                      <Select
                        value={getAttendanceStatus(student.id)}
                        onValueChange={(value) => {
                          if (value) {
                            markAttendance.mutate({
                              studentId: student.id,
                              status: value as 'present' | 'absent' | 'late'
                            });
                          }
                        }}
                      >
                        <SelectTrigger className="w-[180px]">
                          <SelectValue placeholder="Mark attendance" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">Present</SelectItem>
                          <SelectItem value="absent">Absent</SelectItem>
                          <SelectItem value="late">Late</SelectItem>
                        </SelectContent>
                      </Select>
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
