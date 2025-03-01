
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
      className="p-4 border border-cyan-500 rounded-lg hover:border-orange-500 transition-colors cursor-pointer bg-white"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-500">
          {student.full_name.charAt(0)}
        </div>
        <div>
          <p className="font-medium text-blue-600">{student.full_name}</p>
          <p className="text-sm text-blue-400">ID: {student.roll_number}</p>
        </div>
      </div>
    </motion.div>
  );
};
