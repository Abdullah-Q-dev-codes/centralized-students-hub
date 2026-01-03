
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { Student } from "@/types/database.types";

interface StudentCardProps {
  student: Student;
  index?: number;
}

export const StudentCard = ({ student, index = 0 }: StudentCardProps) => {
  const navigate = useNavigate();

  // Generate a consistent color based on student name
  const colors = [
    { bg: "bg-primary/20", text: "text-primary", ring: "ring-primary/30" },
    { bg: "bg-accent/20", text: "text-accent", ring: "ring-accent/30" },
    { bg: "bg-info/20", text: "text-info", ring: "ring-info/30" },
    { bg: "bg-warning/20", text: "text-warning", ring: "ring-warning/30" },
  ];
  const colorIndex = student.full_name.charCodeAt(0) % colors.length;
  const color = colors[colorIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="group relative p-4 glass-card rounded-xl cursor-pointer transition-all duration-300 hover:border-primary/30"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-xl ${color.bg} flex items-center justify-center ring-2 ${color.ring} transition-transform duration-300 group-hover:scale-105`}>
            <span className={`text-lg font-bold ${color.text}`}>
              {student.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
              {student.full_name}
            </p>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              {student.roll_number}
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
      </div>
    </motion.div>
  );
};
