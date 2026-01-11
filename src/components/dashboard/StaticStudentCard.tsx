import { motion } from "framer-motion";
import type { Student } from "@/types/database.types";

interface StaticStudentCardProps {
  student: Student;
  index?: number;
}

export const StaticStudentCard = ({ student, index = 0 }: StaticStudentCardProps) => {
  // Generate a consistent color based on student name
  const colors = [
    { bg: "bg-primary/20", text: "text-primary", ring: "ring-primary/30" },
    { bg: "bg-accent/20", text: "text-accent", ring: "ring-accent/30" },
    { bg: "bg-blue-500/20", text: "text-blue-500", ring: "ring-blue-500/30" },
    { bg: "bg-amber-500/20", text: "text-amber-500", ring: "ring-amber-500/30" },
  ];
  const colorIndex = student.full_name.charCodeAt(0) % colors.length;
  const color = colors[colorIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group relative p-4 glass-card rounded-xl transition-all duration-300"
    >
      <div className="relative flex items-center gap-3">
        <div className={`h-11 w-11 rounded-xl ${color.bg} flex items-center justify-center ring-2 ${color.ring}`}>
          <span className={`text-lg font-bold ${color.text}`}>
            {student.full_name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="space-y-0.5">
          <p className="font-semibold text-foreground">
            {student.full_name}
          </p>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
            {student.roll_number}
          </p>
        </div>
      </div>
    </motion.div>
  );
};
