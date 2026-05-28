import { motion } from "framer-motion";
import type { Student } from "@/types/database.types";

interface StaticStudentCardProps {
  student: Student;
  index?: number;
  compact?: boolean;
}

export const StaticStudentCard = ({ student, index = 0, compact = false }: StaticStudentCardProps) => {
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className={`group relative flex items-center gap-3 rounded-lg transition-all duration-200 hover:bg-muted/40 ${
        compact ? "p-2" : "p-4 glass-card"
      }`}
    >
      <div
        className={`${compact ? "h-9 w-9" : "h-11 w-11"} rounded-xl ${color.bg} flex items-center justify-center ring-2 ${color.ring} shrink-0`}
      >
        <span className={`${compact ? "text-sm" : "text-lg"} font-bold ${color.text}`}>
          {student.full_name.charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className={`font-semibold text-foreground truncate ${compact ? "text-sm" : ""}`}>
          {student.full_name}
        </p>
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
          {student.roll_number}
        </p>
      </div>
    </motion.div>
  );
};
