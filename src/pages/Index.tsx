
import { useState, useEffect } from "react";
import { Users, UserPlus, Calendar, GraduationCap, Edit2 } from "lucide-react";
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
  });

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
    <div className="min-h-screen bg-[#f1f0fb] pb-8">
      <div className="container px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h1 className="text-4xl font-semibold text-[#1e40af]">Dashboard</h1>
              <div className="flex flex-wrap items-center gap-3">
                <SearchBar value={searchQuery} onChange={setSearchQuery} />
                <Button onClick={() => navigate("/marks")} variant="outline" className="border-[#0ea5e9] text-[#1e40af] hover:bg-[#e0f2fe]">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Marks
                </Button>
                <Button onClick={() => navigate("/student-management")} variant="outline" className="border-[#0ea5e9] text-[#1e40af] hover:bg-[#e0f2fe]">
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button onClick={() => navigate("/attendance")} variant="outline" className="border-[#0ea5e9] text-[#1e40af] hover:bg-[#e0f2fe]">
                  <Calendar className="h-4 w-4 mr-2" />
                  Attendance
                </Button>
                <Button onClick={() => navigate("/add-student")} className="bg-[#f97316] hover:bg-[#ea580c] text-white">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {statsCards.map((stat) => (
                <StatsCard key={stat.title} {...stat} />
              ))}
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-[#0ea5e9]">
              <StudentsGrid
                title={searchQuery ? "Search Results" : "Recent Students"}
                students={students || []}
                isLoading={isLoading}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
