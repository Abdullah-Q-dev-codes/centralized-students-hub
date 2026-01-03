
import { useState, useEffect } from "react";
import { Users, UserPlus, Calendar, GraduationCap, Edit2, Table, Layers, Sparkles, TrendingUp, Clock } from "lucide-react";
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
  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState({
    totalStudents: 0,
    newEnrollments: 0,
    totalBatches: 0,
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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
    { title: "Total Students", value: stats.totalStudents.toLocaleString(), icon: Users, gradient: "primary" as const },
    { title: "Active Batches", value: stats.totalBatches.toLocaleString(), icon: Layers, gradient: "accent" as const },
    { title: "New This Month", value: stats.newEnrollments.toLocaleString(), icon: TrendingUp, gradient: "cool" as const },
  ];

  const quickActions = [
    { label: "Batches", icon: Layers, path: "/batches", variant: "outline" as const },
    { label: "Marks", icon: GraduationCap, path: "/marks", variant: "outline" as const },
    { label: "Timetable", icon: Table, path: "/timetable", variant: "outline" as const },
    { label: "Edit", icon: Edit2, path: "/student-management", variant: "outline" as const },
    { label: "Attendance", icon: Calendar, path: "/attendance", variant: "outline" as const },
    { label: "Add Student", icon: UserPlus, path: "/add-student", variant: "default" as const },
  ];

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="relative container px-4 py-8 space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-2"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center gap-2 text-muted-foreground"
              >
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-bold">
                <span className="text-foreground">{getGreeting()}</span>
                <span className="gradient-text ml-2">!</span>
              </h1>
              <p className="text-muted-foreground text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Here's what's happening with your students today.
              </p>
            </div>
            
            {/* Quick Actions */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center gap-2"
            >
              {quickActions.map((action, index) => (
                <motion.div
                  key={action.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + index * 0.05 }}
                >
                  <Button 
                    onClick={() => navigate(action.path)} 
                    variant={action.variant}
                    className={action.variant === "default" 
                      ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300" 
                      : "glass-card hover:border-primary/30 transition-all duration-300"
                    }
                  >
                    <action.icon className="h-4 w-4 mr-2" />
                    {action.label}
                  </Button>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {statsCards.map((stat, index) => (
            <StatsCard 
              key={stat.title} 
              {...stat} 
              delay={0.5 + index * 0.1}
            />
          ))}
        </div>

        {/* Search and Students Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="glass-card rounded-2xl p-6 space-y-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-foreground">Student Directory</h2>
              <p className="text-muted-foreground text-sm">Manage and view all enrolled students</p>
            </div>
            <SearchBar value={searchQuery} onChange={setSearchQuery} />
          </div>

          <StudentsGrid
            title={searchQuery ? "Search Results" : "Recent Students"}
            students={students || []}
            isLoading={isLoadingStudents}
          />
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
