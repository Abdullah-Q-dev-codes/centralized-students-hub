
import type { Student } from "@/types/database.types";
import { StudentCard } from "./StudentCard";

interface StudentsGridProps {
  title: string;
  students: Student[];
  isLoading: boolean;
}

export const StudentsGrid = ({ title, students, isLoading }: StudentsGridProps) => {
  return (
    <>
      <h2 className="text-xl font-semibold text-foreground mb-4">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <p className="text-muted-foreground">Loading students...</p>
        ) : students?.length === 0 ? (
          <p className="text-muted-foreground">No students found</p>
        ) : (
          students?.map((student) => (
            <StudentCard key={student.id} student={student} />
          ))
        )}
      </div>
    </>
  );
};
