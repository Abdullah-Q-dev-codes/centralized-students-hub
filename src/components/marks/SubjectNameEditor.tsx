
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Edit2 } from "lucide-react";

interface SubjectNameEditorProps {
  subjectName: string;
  isEditing: boolean;
  onEdit: () => void;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export const SubjectNameEditor = ({
  subjectName,
  isEditing,
  onEdit,
  onChange,
  onBlur,
}: SubjectNameEditorProps) => {
  return isEditing ? (
    <Input
      value={subjectName}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      onKeyDown={(e) => e.key === 'Enter' && onBlur()}
      className="w-48"
      autoFocus
    />
  ) : (
    <div className="flex items-center gap-2">
      <span className="font-medium">{subjectName}</span>
      <Button
        variant="ghost"
        size="icon"
        onClick={onEdit}
      >
        <Edit2 className="h-4 w-4" />
      </Button>
    </div>
  );
};
