
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import type { StudentWithMarks, StudentMarks } from "@/types/marks.types";

interface StudentMarksRowProps {
  student: StudentWithMarks;
  editedMarks: StudentMarks;
  onMarkChange: (category: keyof StudentMarks, value: string) => void;
  onSave: () => void;
}

export const StudentMarksRow = ({
  student,
  editedMarks,
  onMarkChange,
  onSave,
}: StudentMarksRowProps) => {
  const total = (editedMarks?.assignment ?? student.marks.assignment) +
    (editedMarks?.cia_test ?? student.marks.cia_test) +
    (editedMarks?.regularity ?? student.marks.regularity);

  return (
    <tr className="border-b border-border">
      <td className="py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
            {student.full_name.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-foreground">{student.full_name}</p>
            <p className="text-sm text-muted-foreground">ID: {student.roll_number}</p>
          </div>
        </div>
      </td>
      <td className="text-center py-4 px-4">
        <Input
          type="number"
          value={editedMarks?.assignment ?? student.marks.assignment}
          onChange={(e) => onMarkChange('assignment', e.target.value)}
          className="w-20 text-center mx-auto"
          min="0"
          max="10"
        />
      </td>
      <td className="text-center py-4 px-4">
        <Input
          type="number"
          value={editedMarks?.cia_test ?? student.marks.cia_test}
          onChange={(e) => onMarkChange('cia_test', e.target.value)}
          className="w-20 text-center mx-auto"
          min="0"
          max="10"
        />
      </td>
      <td className="text-center py-4 px-4">
        <Input
          type="number"
          value={editedMarks?.regularity ?? student.marks.regularity}
          onChange={(e) => onMarkChange('regularity', e.target.value)}
          className="w-20 text-center mx-auto"
          min="0"
          max="5"
        />
      </td>
      <td className="text-center py-4 px-4 font-medium">
        {total}
      </td>
      <td className="text-center py-4 px-4">
        <Button
          size="sm"
          onClick={onSave}
          className="w-20"
        >
          <Save className="h-4 w-4 mr-2" />
          Save
        </Button>
      </td>
    </tr>
  );
};
