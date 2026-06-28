import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Student, Batch } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { StudentsGrid } from "@/components/dashboard/StudentsGrid";

const StudentManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: students, isLoading } = useQuery({
    queryKey: ['students-academic', searchQuery],
    queryFn: async () => {
      let query = supabase.from('students').select('*').order('roll_number');
      if (searchQuery) query = query.ilike('full_name', `%${searchQuery}%`);
      const { data, error } = await query;
      if (error) {
        toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" });
        throw error;
      }
      const { sortByRollTail } = await import('@/lib/sortStudents');
      return sortByRollTail(data as Student[]) as Student[];
    },
  });

  const { data: batches } = useQuery({
    queryKey: ['batches-academic'],
    queryFn: async () => {
      const { data, error } = await supabase.from('batches').select('*').order('name');
      if (error) throw error;
      return data as Batch[];
    },
  });

  return (
    <div className="min-h-screen">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="relative px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3"
        >
          <Button variant="outline" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold gradient-text">Academic Performance</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">Overview by batch</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-2xl p-4 sm:p-6 space-y-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-foreground">Performance by Batch</h2>
              <p className="text-muted-foreground text-sm">Track academic performance across all batches</p>
            </div>
            <SearchBar value={searchQuery} onChange={setSearchQuery} />
          </div>

          <StudentsGrid
            title={searchQuery ? "Search Results" : "Batch Directory"}
            students={students || []}
            batches={batches || []}
            isLoading={isLoading}
          />
        </motion.div>
      </div>
    </div>
  );
};

export default StudentManagement;
