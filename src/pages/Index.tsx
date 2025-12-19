
import { useState, useEffect } from "react";
import { Users, UserPlus, Calendar, GraduationCap, Edit2, Table, Layers } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import type { Student } from "@/types/database.types";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { StudentsGrid } from "@/components/dashboard/StudentsGrid";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    totalStudents: 0,
    newEnrollments: 0,
    totalBatches: 0,
  });

  const { data: students, isLoading: isLoadingStudents } = useQuery({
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

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { count: totalStudents } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true });

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const { count: newEnrollments } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true })
          .gte('enrollment_date', thirtyDaysAgo.toISOString());

        const { count: totalBatches } = await supabase
          .from('batches')
          .select('*', { count: 'exact', head: true });

        setStats({
          totalStudents: totalStudents || 0,
          newEnrollments: newEnrollments || 0,
          totalBatches: totalBatches || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
  }, []);

  const statsCards = [
    { title: "Total Students", value: stats.totalStudents.toLocaleString(), icon: Users },
    { title: "Total Batches", value: stats.totalBatches.toLocaleString(), icon: Layers },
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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h1 className="text-3xl font-semibold text-foreground">Dashboard</h1>
              <div className="flex flex-wrap items-center gap-3">
                <SearchBar value={searchQuery} onChange={setSearchQuery} />
                <Button onClick={() => navigate("/batches")} variant="outline">
                  <Layers className="h-4 w-4 mr-2" />
                  Batches
                </Button>
                <Button onClick={() => navigate("/marks")} variant="outline">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Marks
                </Button>
                <Button onClick={() => navigate("/timetable")} variant="outline">
                  <Table className="h-4 w-4 mr-2" />
                  Timetable
                </Button>
                <Button onClick={() => navigate("/student-management")} variant="outline">
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {statsCards.map((stat) => (
                <StatsCard key={stat.title} {...stat} />
              ))}
            </div>

            <div className="bg-card rounded-xl shadow-sm p-6 border border-border">
              <StudentsGrid
                title={searchQuery ? "Search Results" : "Recent Students"}
                students={students || []}
                isLoading={isLoadingStudents}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;

