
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
      className="p-4 border border-[#8B5CF6]/40 rounded-lg hover:border-[#F97316] hover:shadow-lg hover:shadow-[#F97316]/20 transition-all cursor-pointer bg-[#1A1F2C]"
      onClick={() => navigate(`/edit-student/${student.id}`)}
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-[#8B5CF6]/20 flex items-center justify-center text-[#F97316] font-medium">
          {student.full_name.charAt(0)}
        </div>
        <div>
          <p className="font-bold text-white">{student.full_name}</p>
          <p className="text-sm text-[#8B5CF6]">ID: {student.roll_number}</p>
        </div>
      </div>
    </motion.div>
  );
};
