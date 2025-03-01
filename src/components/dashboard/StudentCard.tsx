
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
      className="p-4 border-2 border-[#0ea5e9] rounded-lg hover:border-[#f97316] hover:shadow-md transition-all cursor-pointer bg-white"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-[#fff7ed] flex items-center justify-center text-[#f97316] font-medium">
          {student.full_name.charAt(0)}
        </div>
        <div>
          <p className="font-medium text-[#1e3a8a]">{student.full_name}</p>
          <p className="text-sm text-[#3b82f6]">ID: {student.roll_number}</p>
        </div>
      </div>
    </motion.div>
  );
};
