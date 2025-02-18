
import { useState } from "react";
import { Edit2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";

const Marks = () => {
  const { toast } = useToast();
  const [subjectName, setSubjectName] = useState("Subject 1");
  const [isEditingSubject, setIsEditingSubject] = useState(false);

  const { data: students, isLoading } = useQuery({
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

      return data.map(student => ({
        ...student,
        marks: {
          assignment: student.subject_marks?.find(m => m.mark_category === 'assignment' && m.subject_name === subjectName)?.marks || 0,
          cia_test: student.subject_marks?.find(m => m.mark_category === 'cia_test' && m.subject_name === subjectName)?.marks || 0,
          regularity: student.subject_marks?.find(m => m.mark_category === 'regularity' && m.subject_name === subjectName)?.marks || 0,
        }
      }));
    },
  });

  const updateMark = async (studentId: string, category: 'assignment' | 'cia_test' | 'regularity', value: number) => {
    const maxMark = category === 'regularity' ? 5 : 10;
    if (value < 0 || value > maxMark) {
      toast({
        title: "Invalid Mark",
        description: `Marks must be between 0 and ${maxMark}`,
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from('subject_marks')
      .upsert({
        student_id: studentId,
        subject_name: subjectName,
        mark_category: category,
        marks: value
      }, {
        onConflict: 'student_id,subject_name,mark_category'
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update marks",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Marks updated successfully",
    });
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
                <div className="flex items-center gap-2">
                  {isEditingSubject ? (
                    <Input
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      onBlur={() => setIsEditingSubject(false)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingSubject(false)}
                      className="w-48"
                      autoFocus
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{subjectName}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsEditingSubject(true)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-4">Student</th>
                      <th className="text-center py-2 px-4">Assignment (10)</th>
                      <th className="text-center py-2 px-4">CIA Test (10)</th>
                      <th className="text-center py-2 px-4">Regularity (5)</th>
                      <th className="text-center py-2 px-4">Total (25)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-muted-foreground">
                          Loading students...
                        </td>
                      </tr>
                    ) : students?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-4 text-muted-foreground">
                          No students found
                        </td>
                      </tr>
                    ) : (
                      students?.map((student) => (
                        <tr key={student.id} className="border-b border-border">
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
                              value={student.marks.assignment}
                              onChange={(e) => updateMark(student.id, 'assignment', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={student.marks.cia_test}
                              onChange={(e) => updateMark(student.id, 'cia_test', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={student.marks.regularity}
                              onChange={(e) => updateMark(student.id, 'regularity', Number(e.target.value))}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="5"
                            />
                          </td>
                          <td className="text-center py-4 px-4 font-medium">
                            {Number(student.marks.assignment) + Number(student.marks.cia_test) + Number(student.marks.regularity)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Marks;
