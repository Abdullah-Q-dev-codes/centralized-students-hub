
import { StudentMarksRow } from "./StudentMarksRow";
import type { StudentWithMarks, StudentMarks } from "@/types/marks.types";

interface MarksTableProps {
  students: StudentWithMarks[] | undefined;
  isLoading: boolean;
  editedMarks: Record<string, StudentMarks>;
  onMarkChange: (studentId: string, category: keyof StudentMarks, value: string) => void;
  onSave: (studentId: string) => void;
}

export const MarksTable = ({
  students,
  isLoading,
  editedMarks,
  onMarkChange,
  onSave,
}: MarksTableProps) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-2 px-4">Student</th>
            <th className="text-center py-2 px-4">Assignment (10)</th>
            <th className="text-center py-2 px-4">CIA Test (10)</th>
            <th className="text-center py-2 px-4">Regularity (5)</th>
            <th className="text-center py-2 px-4">Total (25)</th>
            <th className="text-center py-2 px-4">Actions</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={6} className="text-center py-4 text-muted-foreground">
                Loading students...
              </td>
            </tr>
          ) : students?.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-4 text-muted-foreground">
                No students found
              </td>
            </tr>
          ) : (
            students?.map((student) => (
              <StudentMarksRow
                key={student.id}
                student={student}
                editedMarks={editedMarks[student.id]}
                onMarkChange={(category, value) => onMarkChange(student.id, category, value)}
                onSave={() => onSave(student.id)}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
