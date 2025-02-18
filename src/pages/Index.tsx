import { useState, useEffect } from "react";
import { Search, Users, UserPlus, Calendar, Edit2 } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import type { Student } from "@/types/database.types";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectName, setSubjectName] = useState("Subject 1");
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 0,
    newEnrollments: 0,
  });

  // Fetch students with search and their marks
  const { data: studentsWithMarks, isLoading } = useQuery({
    queryKey: ['students-marks', searchQuery, subjectName],
    queryFn: async () => {
      let query = supabase
        .from('students')
        .select(`
          *,
          subject_marks(*)
        `)
        .order('created_at', { ascending: false });

      if (searchQuery) {
        query = query.ilike('full_name', `%${searchQuery}%`);
      } else {
        query = query.limit(3);
      }

      const { data, error } = await query;

      if (error) {
        toast({
          title: "Error",
          description: "Failed to fetch students",
          variant: "destructive",
        });
        throw error;
      }

      return data.map(student => ({
        ...student,
        marks: {
          assignment: student.subject_marks?.find(m => m.mark_category === 'assignment' && m.subject_name === subjectName)?.marks || 0,
          cia_test: student.subject_marks?.find(m => m.mark_category === 'cia_test' && m.subject_name === subjectName)?.marks || 0,
          regularity: student.subject_marks?.find(m => m.mark_category === 'regularity' && m.subject_name === subjectName)?.marks || 0,
        }
      }));
    },
  });

  const updateMark = async (studentId: string, category: 'assignment' | 'cia_test' | 'regularity', value: number) => {
    const maxMark = category === 'regularity' ? 5 : 10;
    if (value < 0 || value > maxMark) {
      toast({
        title: "Invalid Mark",
        description: `Marks must be between 0 and ${maxMark}`,
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from('subject_marks')
      .upsert({
        student_id: studentId,
        subject_name: subjectName,
        mark_category: category,
        marks: value
      }, {
        onConflict: 'student_id,subject_name,mark_category'
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update marks",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Marks updated successfully",
    });
  };

  // Fetch statistics
  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get total students
        const { count: totalStudents } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true });

        // Get new enrollments (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const { count: newEnrollments } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true })
          .gte('enrollment_date', thirtyDaysAgo.toISOString());

        setStats({
          totalStudents: totalStudents || 0,
          newEnrollments: newEnrollments || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
  }, []);

  const statsCards = [
    { title: "Total Students", value: stats.totalStudents.toLocaleString(), icon: Users },
    { title: "New Enrollments", value: stats.newEnrollments.toLocaleString(), icon: UserPlus },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col gap-8">
            <div className="flex items-center justify-between">
              <h1 className="text-4xl font-semibold text-foreground">Dashboard</h1>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 w-64 transition-all bg-background text-foreground"
                  />
                  <Search className="absolute left-3 top-2.5 text-muted-foreground h-5 w-5" />
                </div>
                <Button onClick={() => navigate("/attendance")} variant="outline">
                  <Calendar className="h-4 w-4 mr-2" />
                  Attendance
                </Button>
                <Button onClick={() => navigate("/add-student")}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {statsCards.map((stat) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.title}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="bg-card p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-border"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary/10 rounded-lg">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{stat.title}</p>
                        <p className="text-2xl font-semibold text-foreground">
                          {stat.value}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="bg-card rounded-xl shadow-sm p-6 border border-border">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-foreground">
                  {searchQuery ? "Search Results" : "Recent Students"}
                </h2>
                <div className="flex items-center gap-2">
                  {isEditingSubject ? (
                    <Input
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      onBlur={() => setIsEditingSubject(false)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingSubject(false)}
                      className="w-48"
                      autoFocus
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{subjectName}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsEditingSubject(true)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-4">Student</th>
                      <th className="text-center py-2 px-4">Assignment (10)</th>
                      <th className="text-center py-2 px-4">CIA Test (10)</th>
                      <th className="text-center py-2 px-4">Regularity (5)</th>
                      <th className="text-center py-2 px-4">Total (25)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-muted-foreground">
                          Loading students...
                        </td>
                      </tr>
                    ) : studentsWithMarks?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-muted-foreground">
                          No students found
                        </td>
                      </tr>
                    ) : (
                      studentsWithMarks?.map((student) => (
                        <tr key={student.id} className="border-b border-border">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
                                {student.full_name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{student.full_name}</p>
                                <p className="text-sm text-muted-foreground">ID: {student.roll_number}</p>
                              </div>
                            </div>
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={student.marks.assignment}
                              onChange={(e) => updateMark(student.id, 'assignment', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={student.marks.cia_test}
                              onChange={(e) => updateMark(student.id, 'cia_test', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={student.marks.regularity}
                              onChange={(e) => updateMark(student.id, 'regularity', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="5"
                            />
                          </td>
                          <td className="text-center py-4 px-4 font-medium">
                            {Number(student.marks.assignment) + Number(student.marks.cia_test) + Number(student.marks.regularity)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
