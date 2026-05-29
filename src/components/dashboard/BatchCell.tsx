import { motion } from "framer-motion";
import { Users, GraduationCap, Calendar } from "lucide-react";
import type { Student, Batch } from "@/types/database.types";
import { StaticStudentCard } from "./StaticStudentCard";

interface BatchCellProps {
  batch: Batch | { id: string; name: string; year: number | null };
  students: Student[];
  index: number;
}

const ACCENTS = [
  {
    badge: "bg-gradient-to-br from-primary to-primary/60 text-primary-foreground",
    border: "before:bg-gradient-to-r before:from-primary before:to-primary/40",
    glow: "hover:shadow-primary/20",
    chip: "bg-primary/15 text-primary border-primary/30",
    ring: "ring-primary/20",
  },
  {
    badge: "bg-gradient-to-br from-accent to-accent/60 text-accent-foreground",
    border: "before:bg-gradient-to-r before:from-accent before:to-accent/40",
    glow: "hover:shadow-accent/20",
    chip: "bg-accent/15 text-accent border-accent/30",
    ring: "ring-accent/20",
  },
  {
    badge: "bg-gradient-to-br from-info to-info/60 text-info-foreground",
    border: "before:bg-gradient-to-r before:from-info before:to-info/40",
    glow: "hover:shadow-info/20",
    chip: "bg-info/15 text-info border-info/30",
    ring: "ring-info/20",
  },
  {
    badge: "bg-gradient-to-br from-warning to-warning/60 text-warning-foreground",
    border: "before:bg-gradient-to-r before:from-warning before:to-warning/40",
    glow: "hover:shadow-warning/20",
    chip: "bg-warning/15 text-warning border-warning/30",
    ring: "ring-warning/20",
  },
];

export const BatchCell = ({ batch, students, index }: BatchCellProps) => {
  const accent = ACCENTS[index % ACCENTS.length];
  const letter = batch.name?.trim()?.charAt(0).toUpperCase() || "?";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className={`group relative glass-card rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl ${accent.glow}
        before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-[3px] ${accent.border}`}
    >
      {/* Header */}
      <div className="p-3 sm:p-5 pb-3 sm:pb-4 flex items-start gap-2 sm:gap-4 border-b border-border/40">
        <div
          className={`h-10 w-10 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl ${accent.badge} flex items-center justify-center text-lg sm:text-2xl font-bold shadow-lg ring-2 sm:ring-4 ${accent.ring} shrink-0`}
        >
          {letter}
        </div>
        <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <h3 className="text-sm sm:text-lg font-bold text-foreground truncate">{batch.name}</h3>
            <span
              className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-semibold border ${accent.chip} flex items-center gap-1`}
            >
              <Users className="h-3 w-3" />
              {students.length}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-muted-foreground flex-wrap">
            {batch.year != null && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Year {batch.year}
              </span>
            )}
            <span className="hidden sm:flex items-center gap-1">
              <GraduationCap className="h-3 w-3" />
              Batch {letter}
            </span>
          </div>
        </div>
      </div>

      {/* Students list */}
      <div className="flex-1 p-3 max-h-[320px] overflow-y-auto scrollbar-thin">
        {students.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center py-6 px-4">
            <div className="p-3 rounded-full bg-muted/40 mb-2">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">No students yet</p>
            <p className="text-xs text-muted-foreground/70 mt-0.5">This batch is empty</p>
          </div>
        ) : (
          <div className="space-y-1">
            {students.map((s, i) => (
              <StaticStudentCard key={s.id} student={s} index={i} compact />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
