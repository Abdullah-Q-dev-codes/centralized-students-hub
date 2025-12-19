import { useState, useEffect } from "react";
import { Plus, Save, ArrowLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { BatchSelector } from "@/components/BatchSelector";

interface StudentMarks {
  assignment: number;
  cia_test: number;
  regularity: number;
}

const Marks = () => {
  const { toast } = useToast();
  const [subjectName, setSubjectName] = useState("");
  const [isAddSubjectDialogOpen, setIsAddSubjectDialogOpen] = useState(false);
  const [editedMarks, setEditedMarks] = useState<Record<string, StudentMarks>>({});
  const [subjectsList, setSubjectsList] = useState<string[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");

  // Form for adding a new subject
  const form = useForm({
    defaultValues: {
      newSubjectName: "",
    },
  });

  // Fetch all unique subject names from the database
  const fetchSubjects = async () => {
    const { data, error } = await supabase
      .from('subject_marks')
      .select('subject_name')
      .order('subject_name');

    if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch subjects",
        variant: "destructive",
      });
      return [];
    }

    const uniqueSubjects = [...new Set(data.map(item => item.subject_name))];
    return uniqueSubjects;
  };

  // Load subjects on component mount
  useEffect(() => {
    const loadSubjects = async () => {
      const subjects = await fetchSubjects();
      setSubjectsList(subjects);
      
      if (subjects.length > 0) {
        setSubjectName(subjects[0]);
      } else {
        setSubjectName("Subject 1");
        setSubjectsList(["Subject 1"]);
      }
    };
    
    loadSubjects();
  }, []);

  // Query to fetch students and their marks for the selected subject and batch
  const { data: students, isLoading, refetch } = useQuery({
    queryKey: ['students-marks', subjectName, selectedBatchId],
    queryFn: async () => {
      if (!subjectName || !selectedBatchId) return [];
      
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          subject_marks(*)
        `)
        .eq('status', 'active')
        .eq('batch_id', selectedBatchId)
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
        const subjectMarks = student.subject_marks?.filter(m => 
          m.subject_name === subjectName
        ) || [];
        
        const marks = {
          assignment: subjectMarks.find(m => m.mark_category === 'assignment')?.marks || 0,
          cia_test: subjectMarks.find(m => m.mark_category === 'cia_test')?.marks || 0,
          regularity: subjectMarks.find(m => m.mark_category === 'regularity')?.marks || 0,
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
    enabled: !!subjectName && !!selectedBatchId,
  });

  // Handle switching between subjects
  const handleSubjectChange = (value: string) => {
    setSubjectName(value);
    setEditedMarks({});
  };

  // Handle adding a new subject
  const addNewSubject = async (data: { newSubjectName: string }) => {
    const newSubject = data.newSubjectName.trim();
    
    if (!newSubject) {
      toast({
        title: "Error",
        description: "Subject name cannot be empty",
        variant: "destructive",
      });
      return;
    }
    
    if (subjectsList.includes(newSubject)) {
      toast({
        title: "Error",
        description: "Subject already exists",
        variant: "destructive",
      });
      return;
    }
    
    setSubjectsList(prev => [...prev, newSubject]);
    setSubjectName(newSubject);
    setIsAddSubjectDialogOpen(false);
    form.reset();
    
    toast({
      title: "Success",
      description: `Subject "${newSubject}" added successfully`,
    });
  };

  // Handle mark change for a student in a specific category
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

  // Save marks for a student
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

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setEditedMarks({});
  };

  // Show batch selector if no batch selected
  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Student Marks</h1>
                <p className="text-muted-foreground mt-2">Select a batch to manage marks</p>
              </div>
              <BatchSelector 
                onSelectBatch={handleSelectBatch}
                title="Select Batch"
                description="Choose a batch to view and manage student marks"
              />
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-8">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setSelectedBatchId(null)}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-3xl font-semibold text-foreground">
                  Marks - {selectedBatchName}
                </h1>
                <p className="text-muted-foreground mt-2">Manage and track student marks</p>
              </div>
            </div>

            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-foreground">Internal Marks</h2>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-3">
                    <Select value={subjectName} onValueChange={handleSubjectChange}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjectsList.map((subject) => (
                          <SelectItem key={subject} value={subject}>
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Dialog open={isAddSubjectDialogOpen} onOpenChange={setIsAddSubjectDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="icon">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Subject</DialogTitle>
                        </DialogHeader>
                        
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(addNewSubject)} className="space-y-4">
                            <FormField
                              control={form.control}
                              name="newSubjectName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Subject Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Enter subject name" {...field} />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            
                            <div className="flex justify-end gap-2">
                              <DialogClose asChild>
                                <Button variant="outline">Cancel</Button>
                              </DialogClose>
                              <Button type="submit">Add Subject</Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </div>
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
                          No students found in this batch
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
                              value={editedMarks[student.id]?.assignment ?? student.marks.assignment}
                              onChange={(e) => handleMarkChange(student.id, 'assignment', e.target.value)}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={editedMarks[student.id]?.cia_test ?? student.marks.cia_test}
                              onChange={(e) => handleMarkChange(student.id, 'cia_test', e.target.value)}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="10"
                            />
                          </td>
                          <td className="text-center py-4 px-4">
                            <Input
                              type="number"
                              value={editedMarks[student.id]?.regularity ?? student.marks.regularity}
                              onChange={(e) => handleMarkChange(student.id, 'regularity', e.target.value)}
                              className="w-20 text-center mx-auto"
                              min="0"
                              max="5"
                            />
                          </td>
                          <td className="text-center py-4 px-4 font-medium">
                            {(editedMarks[student.id]?.assignment ?? student.marks.assignment) +
                              (editedMarks[student.id]?.cia_test ?? student.marks.cia_test) +
                              (editedMarks[student.id]?.regularity ?? student.marks.regularity)}
                          </td>
                          <td className="text-center py-4 px-4">
                            <Button
                              size="sm"
                              onClick={() => saveMarks(student.id)}
                              className="w-20"
                            >
                              <Save className="h-4 w-4 mr-2" />
                              Save
                            </Button>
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
