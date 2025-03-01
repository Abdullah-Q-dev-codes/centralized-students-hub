
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import type { Student } from "@/types/database.types";

interface StudentCardProps {
  student: Student;
}

export const StudentCard = ({ student }: StudentCardProps) => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 border border-border rounded-lg hover:border-primary hover:shadow-lg transition-all cursor-pointer bg-card/50"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium">
          {student.full_name.charAt(0)}
        </div>
        <div>
          <p className="font-bold text-foreground">{student.full_name}</p>
          <p className="text-sm text-muted-foreground">ID: {student.roll_number}</p>
        </div>
      </div>
    </motion.div>
  );
};
