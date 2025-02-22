
import { useState, useEffect } from "react";
import { Search, Users, UserPlus, Calendar, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import type { Student } from "@/types/database.types";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    totalStudents: 0,
    newEnrollments: 0,
  });

  // Fetch students with search
  const { data: students, isLoading } = useQuery({
    queryKey: ['students', searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (searchQuery) {
        query = query.ilike('full_name', `%${searchQuery}%`);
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
      return data as Student[];
    },
  });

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

  const recentStudents = students?.slice(0, 3);
  const remainingStudents = students?.slice(3);

  const StudentCard = ({ student }: { student: Student }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 border border-border rounded-lg hover:border-primary/50 transition-colors cursor-pointer bg-card/50"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
          {student.full_name.charAt(0)}
        </div>
        <div>
          <p className="font-medium text-foreground">{student.full_name}</p>
          <p className="text-sm text-muted-foreground">ID: {student.roll_number}</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background pb-8">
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
                <Button onClick={() => navigate("/marks")} variant="outline">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Marks
                </Button>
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
              <h2 className="text-xl font-semibold text-foreground mb-4">
                {searchQuery ? "Search Results" : "Recent Students"}
              </h2>
              
              {/* Recent Students (First 3) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {isLoading ? (
                  <p className="text-muted-foreground">Loading students...</p>
                ) : recentStudents?.length === 0 ? (
                  <p className="text-muted-foreground">No students found</p>
                ) : (
                  recentStudents?.map((student) => (
                    <StudentCard key={student.id} student={student} />
                  ))
                )}
              </div>

              {/* Remaining Students */}
              {remainingStudents && remainingStudents.length > 0 && (
                <>
                  <h3 className="text-lg font-medium text-foreground mb-4">All Students</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {remainingStudents.map((student) => (
                      <StudentCard key={student.id} student={student} />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
