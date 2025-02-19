
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import { MarksTable } from "@/components/marks/MarksTable";
import { SubjectNameEditor } from "@/components/marks/SubjectNameEditor";
import type { StudentMarks } from "@/types/marks.types";

const Marks = () => {
  const { toast } = useToast();
  const [subjectName, setSubjectName] = useState("Subject 1");
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editedMarks, setEditedMarks] = useState<Record<string, StudentMarks>>({});

  const { data: students, isLoading, refetch } = useQuery({
    queryKey: ['students-marks', subjectName],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          subject_marks(*)
        `)
        .eq('status', 'active')
        .order('full_name');

      if (error) {
        toast({
          title: "Error",
          description: "Failed to fetch students",
          variant: "destructive",
        });
        throw error;
      }

      const studentsWithMarks = data.map(student => {
        const marks = {
          assignment: student.subject_marks?.find(m => m.mark_category === 'assignment' && m.subject_name === subjectName)?.marks || 0,
          cia_test: student.subject_marks?.find(m => m.mark_category === 'cia_test' && m.subject_name === subjectName)?.marks || 0,
          regularity: student.subject_marks?.find(m => m.mark_category === 'regularity' && m.subject_name === subjectName)?.marks || 0,
        };
        
        if (!editedMarks[student.id]) {
          setEditedMarks(prev => ({
            ...prev,
            [student.id]: marks
          }));
        }
        
        return {
          ...student,
          marks
        };
      });

      return studentsWithMarks;
    },
  });

  const handleMarkChange = (studentId: string, category: keyof StudentMarks, value: string) => {
    const numValue = value === '' ? 0 : Number(value);
    setEditedMarks(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [category]: numValue
      }
    }));
  };

  const saveMarks = async (studentId: string) => {
    const studentMarks = editedMarks[studentId];
    if (!studentMarks) return;

    const categories: (keyof StudentMarks)[] = ['assignment', 'cia_test', 'regularity'];
    const errors = [];

    for (const category of categories) {
      const value = studentMarks[category];
      const maxMark = category === 'regularity' ? 5 : 10;
      
      if (value < 0 || value > maxMark) {
        errors.push(`${category}: Marks must be between 0 and ${maxMark}`);
      }
    }

    if (errors.length > 0) {
      toast({
        title: "Invalid Marks",
        description: errors.join('\n'),
        variant: "destructive",
      });
      return;
    }

    try {
      const updates = categories.map(category => ({
        student_id: studentId,
        subject_name: subjectName,
        mark_category: category,
        marks: studentMarks[category]
      }));

      const { error } = await supabase
        .from('subject_marks')
        .upsert(updates, {
          onConflict: 'student_id,subject_name,mark_category'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Marks updated successfully",
      });
      
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update marks",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-semibold text-foreground">Student Marks</h1>
              <p className="text-muted-foreground mt-2">Manage and track student marks for different subjects</p>
            </div>

            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-foreground">Internal Marks</h2>
                <SubjectNameEditor
                  subjectName={subjectName}
                  isEditing={isEditingSubject}
                  onEdit={() => setIsEditingSubject(true)}
                  onChange={setSubjectName}
                  onBlur={() => setIsEditingSubject(false)}
                />
              </div>

              <MarksTable
                students={students}
                isLoading={isLoading}
                editedMarks={editedMarks}
                onMarkChange={handleMarkChange}
                onSave={saveMarks}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Marks;
