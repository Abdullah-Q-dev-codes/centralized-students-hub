
import { useState, useEffect } from "react";
import { Users, UserPlus, Sparkles, TrendingUp, Clock, Layers, Activity } from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userName, setUserName] = useState("");
  const [stats, setStats] = useState({
    totalStudents: 0,
    newEnrollments: 0,
    totalBatches: 0,
    attendanceRate: 0,
  });

  // Update every minute (not every second) so the greeting & welcome line stay stable
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // Fetch user's display name
  useEffect(() => {
    const fetchName = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data?.full_name) setUserName(data.full_name);
    };
    fetchName();
  }, [user]);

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

  const { data: batches } = useQuery({
    queryKey: ['batches-dashboard'],
    queryFn: async () => {
      const { data, error } = await supabase.from('batches').select('*').order('name');
      if (error) throw error;
      return data as any[];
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

        // Get attendance rate (present / total for today)
        const today = new Date().toISOString().split('T')[0];
        const { data: attendanceData } = await supabase
          .from('attendance')
          .select('status')
          .eq('date', today);
        
        let attendanceRate = 0;
        if (attendanceData && attendanceData.length > 0) {
          const presentCount = attendanceData.filter(a => a.status === 'present').length;
          attendanceRate = Math.round((presentCount / attendanceData.length) * 100);
        }

        setStats({
          totalStudents: totalStudents || 0,
          newEnrollments: newEnrollments || 0,
          totalBatches: totalBatches || 0,
          attendanceRate,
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
    { title: "Events This Month", value: stats.newEnrollments.toLocaleString(), icon: TrendingUp, gradient: "cool" as const },
    { title: "Today's Attendance", value: `${stats.attendanceRate}%`, icon: Activity, gradient: "warm" as const },
  ];

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  // Random welcome line — picked ONCE per mount so it doesn't flicker
  const [welcomeLine] = useState(() => {
    const lines = [
      "Ready to inspire some young minds today? ✨",
      "Your students are lucky to have you! 🌟",
      "Let's make today count. 🚀",
      "Hope you're having a wonderful day! 💫",
      "Time to shape the future! 🎓",
      "Another great day to teach! 📚",
      "Let's check on your students. 👋",
      "You're doing amazing work! 💪",
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  });

  return (
    <div className="min-h-screen">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-10 left-1/4 w-96 h-96 bg-primary/15 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/3 right-0 w-80 h-80 bg-accent/15 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
        <div className="absolute bottom-1/4 left-0 w-72 h-72 bg-warning/15 rounded-full blur-3xl animate-float" style={{ animationDelay: '-6s' }} />
        <div className="absolute bottom-0 right-1/3 w-72 h-72 bg-[hsl(var(--gold))]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '-9s' }} />
      </div>

      <div className="relative px-6 py-8 space-y-8">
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
                <span className="text-sm font-mono bg-muted/50 px-2 py-0.5 rounded-md">
                  {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-bold">
                <span className="text-foreground">{getGreeting()}</span>
                {userName ? (
                  <span className="gradient-text-rainbow">, {userName.split(' ')[0]}!</span>
                ) : (
                  <span className="gradient-text-rainbow">!</span>
                )}
              </h1>
              <p className="text-muted-foreground text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[hsl(var(--gold))]" />
                {welcomeLine}
              </p>
            </div>
            
            {/* Quick Add Button */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Button 
                onClick={() => navigate('/add-student')} 
                size="lg"
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300"
              >
                <UserPlus className="h-5 w-5 mr-2" />
                Add New Student
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
            title={searchQuery ? "Search Results" : "Batch Directory"}
            students={students || []}
            batches={(batches as any) || []}
            isLoading={isLoadingStudents}
          />

        </motion.div>
      </div>
    </div>
  );
};

export default Index;

