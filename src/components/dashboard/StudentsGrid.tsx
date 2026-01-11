import { motion } from "framer-motion";
import type { Student } from "@/types/database.types";
import { StaticStudentCard } from "./StaticStudentCard";
import { Users } from "lucide-react";

interface StudentsGridProps {
  title: string;
  students: Student[];
  isLoading: boolean;
}

export const StudentsGrid = ({ title, students, isLoading }: StudentsGridProps) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Users className="h-5 w-5 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        {!isLoading && students?.length > 0 && (
          <span className="px-2.5 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full">
            {students.length} students
          </span>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          // Loading skeletons
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 glass-card rounded-xl">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-muted shimmer" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/4 rounded bg-muted shimmer" />
                  <div className="h-3 w-1/2 rounded bg-muted shimmer" />
                </div>
              </div>
            </div>
          ))
        ) : students?.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="p-4 rounded-full bg-muted/50 mb-4">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-medium">No students found</p>
            <p className="text-sm text-muted-foreground/70 mt-1">Try adjusting your search criteria</p>
          </motion.div>
        ) : (
          students?.map((student, index) => (
            <StaticStudentCard key={student.id} student={student} index={index} />
          ))
        )}
      </div>
    </div>
  );
};
