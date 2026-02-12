import { useState, useEffect } from "react";
import { Plus, Save, ArrowLeft, Edit2, Trash2, BarChart3, BookOpen, ClipboardList, TrendingUp, ChevronDown, ChevronUp, AlertTriangle, CheckCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface StudentMarks {
  task1: number;
  task2: number;
  test1: number;
  test2: number;
  regularity: number;
}

interface Test {
  id: string;
  batch_id: string;
  subject_name: string;
  test_name: string;
  max_marks: number;
  created_at: string;
}

interface TestResult {
  id: string;
  test_id: string;
  student_id: string;
  marks: number;
}

const Marks = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [subjectName, setSubjectName] = useState("");
  const [isAddSubjectDialogOpen, setIsAddSubjectDialogOpen] = useState(false);
  const [isAddTestDialogOpen, setIsAddTestDialogOpen] = useState(false);
  const [isEditTestDialogOpen, setIsEditTestDialogOpen] = useState(false);
  const [isDeleteTestDialogOpen, setIsDeleteTestDialogOpen] = useState(false);
  const [testToDelete, setTestToDelete] = useState<Test | null>(null);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [editedMarks, setEditedMarks] = useState<Record<string, StudentMarks>>({});
  const [savedInternalMarks, setSavedInternalMarks] = useState<Record<string, boolean>>({});
  const [testResults, setTestResults] = useState<Record<string, Record<string, number>>>({});
  const [savedTestResults, setSavedTestResults] = useState<Record<string, Record<string, boolean>>>({});
  const [subjectsList, setSubjectsList] = useState<string[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");
  const [activeTab, setActiveTab] = useState("internal");
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [savingStudent, setSavingStudent] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      newSubjectName: "",
    },
  });

  const testForm = useForm({
    defaultValues: {
      testName: "",
      maxMarks: 25,
    },
  });

  const editTestForm = useForm({
    defaultValues: {
      testName: "",
      maxMarks: 25,
    },
  });

  // Fetch all unique subject names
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

  // Fetch students with marks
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
          task1: subjectMarks.find(m => m.mark_category === 'task1')?.marks || 0,
          task2: subjectMarks.find(m => m.mark_category === 'task2')?.marks || 0,
          test1: subjectMarks.find(m => m.mark_category === 'test1')?.marks || 0,
          test2: subjectMarks.find(m => m.mark_category === 'test2')?.marks || 0,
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

  // Fetch tests for the batch and subject
  const { data: tests, refetch: refetchTests } = useQuery({
    queryKey: ['tests', selectedBatchId, subjectName],
    queryFn: async () => {
      if (!selectedBatchId || !subjectName) return [];
      
      const { data, error } = await supabase
        .from('tests')
        .select('*')
        .eq('batch_id', selectedBatchId)
        .eq('subject_name', subjectName)
        .order('created_at');

      if (error) throw error;
      return data as Test[];
    },
    enabled: !!selectedBatchId && !!subjectName,
  });

  // Fetch test results
  const { data: fetchedTestResults, refetch: refetchTestResults } = useQuery({
    queryKey: ['test-results', tests?.map(t => t.id)],
    queryFn: async () => {
      if (!tests || tests.length === 0) return [];
      
      const { data, error } = await supabase
        .from('test_results')
        .select('*')
        .in('test_id', tests.map(t => t.id));

      if (error) throw error;
      
      // Organize results by test_id and student_id
      const organized: Record<string, Record<string, number>> = {};
      data.forEach((result: TestResult) => {
        if (!organized[result.test_id]) {
          organized[result.test_id] = {};
        }
        organized[result.test_id][result.student_id] = result.marks;
      });
      
      setTestResults(organized);
      return data;
    },
    enabled: !!tests && tests.length > 0,
  });

  const handleSubjectChange = (value: string) => {
    setSubjectName(value);
    setEditedMarks({});
  };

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

  const handleMarkChange = (studentId: string, category: keyof StudentMarks, value: string) => {
    const numValue = value === '' ? 0 : Number(value);
    setEditedMarks(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [category]: numValue
      }
    }));
    // Reset saved state when marks change
    setSavedInternalMarks(prev => ({
      ...prev,
      [studentId]: false
    }));
  };

  const saveMarks = async (studentId: string) => {
    const studentMarks = editedMarks[studentId];
    if (!studentMarks) return;

    const categories: (keyof StudentMarks)[] = ['task1', 'task2', 'test1', 'test2', 'regularity'];
    const errors = [];

    for (const category of categories) {
      const value = studentMarks[category];
      const maxMark = 5;
      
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

    setSavingStudent(studentId);

    try {
      const updates = categories.map(category => ({
        student_id: studentId,
        subject_name: subjectName,
        mark_category: category as "task1" | "task2" | "test1" | "test2" | "regularity",
        marks: studentMarks[category]
      }));

      const { error } = await supabase
        .from('subject_marks')
        .upsert(updates as any, {
          onConflict: 'student_id,subject_name,mark_category'
        });

      if (error) throw error;

      // Mark as saved
      setSavedInternalMarks(prev => ({
        ...prev,
        [studentId]: true
      }));

      toast({
        title: "✓ Saved",
        description: "Marks updated successfully",
      });
      
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update marks",
        variant: "destructive",
      });
    } finally {
      setSavingStudent(null);
    }
  };

  // Add new test
  const addTestMutation = useMutation({
    mutationFn: async (data: { testName: string; maxMarks: number }) => {
      const { error } = await supabase
        .from('tests')
        .insert({
          batch_id: selectedBatchId,
          subject_name: subjectName,
          test_name: data.testName,
          max_marks: data.maxMarks,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Test added successfully" });
      setIsAddTestDialogOpen(false);
      testForm.reset();
      refetchTests();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add test", variant: "destructive" });
    },
  });

  // Update test
  const updateTestMutation = useMutation({
    mutationFn: async (data: { id: string; testName: string; maxMarks: number }) => {
      const { error } = await supabase
        .from('tests')
        .update({
          test_name: data.testName,
          max_marks: data.maxMarks,
        })
        .eq('id', data.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Test updated successfully" });
      setIsEditTestDialogOpen(false);
      setEditingTest(null);
      refetchTests();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update test", variant: "destructive" });
    },
  });

  // Delete test
  const deleteTestMutation = useMutation({
    mutationFn: async (testId: string) => {
      const { error } = await supabase
        .from('tests')
        .delete()
        .eq('id', testId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Test deleted successfully" });
      refetchTests();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete test", variant: "destructive" });
    },
  });

  // Save test result
  const saveTestResult = async (testId: string, studentId: string, marks: number) => {
    try {
      const { error } = await supabase
        .from('test_results')
        .upsert({
          test_id: testId,
          student_id: studentId,
          marks: marks,
        }, {
          onConflict: 'test_id,student_id'
        });

      if (error) throw error;

      // Mark as saved
      setSavedTestResults(prev => ({
        ...prev,
        [testId]: {
          ...prev[testId],
          [studentId]: true
        }
      }));

      toast({ title: "Success", description: "Test result saved" });
      refetchTestResults();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save test result", variant: "destructive" });
    }
  };

  const handleTestResultChange = (testId: string, studentId: string, value: string) => {
    const numValue = value === '' ? 0 : Number(value);
    setTestResults(prev => ({
      ...prev,
      [testId]: {
        ...prev[testId],
        [studentId]: numValue
      }
    }));
    // Reset saved state when value changes
    setSavedTestResults(prev => ({
      ...prev,
      [testId]: {
        ...prev[testId],
        [studentId]: false
      }
    }));
  };

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setEditedMarks({});
    setTestResults({});
    setSavedTestResults({});
  };

  const handleDeleteTest = (test: Test) => {
    setTestToDelete(test);
    setIsDeleteTestDialogOpen(true);
  };

  const confirmDeleteTest = () => {
    if (testToDelete) {
      deleteTestMutation.mutate(testToDelete.id);
      setIsDeleteTestDialogOpen(false);
      setTestToDelete(null);
    }
  };

  const openEditTest = (test: Test) => {
    setEditingTest(test);
    editTestForm.setValue('testName', test.test_name);
    editTestForm.setValue('maxMarks', test.max_marks);
    setIsEditTestDialogOpen(true);
  };

  // Calculate performance data for charts
  const getPerformanceData = () => {
    if (!students || !tests || tests.length === 0) return [];
    
    return tests.map(test => {
      const testResultsForTest = testResults[test.id] || {};
      const scores = Object.values(testResultsForTest);
      const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const maxScore = test.max_marks;
      const percentage = maxScore > 0 ? (avgScore / maxScore) * 100 : 0;
      
      return {
        name: test.test_name,
        average: Number(avgScore.toFixed(1)),
        maxMarks: maxScore,
        percentage: Number(percentage.toFixed(1)),
      };
    });
  };

  const getStudentPerformanceData = () => {
    if (!students || !tests || tests.length === 0) return [];
    
    return students.map(student => {
      const studentData: Record<string, unknown> = { name: student.full_name.split(' ')[0] };
      
      tests.forEach(test => {
        const marks = testResults[test.id]?.[student.id] || 0;
        studentData[test.test_name] = marks;
      });
      
      return studentData;
    });
  };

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
          <div className="space-y-6">
            {/* Header */}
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
                <p className="text-muted-foreground mt-1">Manage and track student marks</p>
              </div>
            </div>

            {/* Subject Selector */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Subject</p>
                    <p className="font-semibold text-foreground">{subjectName}</p>
                  </div>
                </div>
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

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
                <TabsTrigger value="internal" className="gap-2">
                  <ClipboardList className="h-4 w-4" />
                  Internal Marks
                </TabsTrigger>
                <TabsTrigger value="tests" className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  Test Performance
                </TabsTrigger>
                <TabsTrigger value="analytics" className="gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Track Performance
                </TabsTrigger>
              </TabsList>

              {/* Internal Marks Tab */}
              <TabsContent value="internal" className="space-y-4">
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-border">
                    <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-primary" />
                      Internal Assessment (Total: 25 Marks)
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Task 1 (5) + Task 2 (5) + Test 1 (5) + Test 2 (5) + Regularity (5)
                    </p>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[200px]">Student</TableHead>
                          <TableHead className="text-center w-[100px]">
                            <div className="flex flex-col items-center">
                              <span>Task 1</span>
                              <span className="text-xs text-muted-foreground">(5)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[100px]">
                            <div className="flex flex-col items-center">
                              <span>Task 2</span>
                              <span className="text-xs text-muted-foreground">(5)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[100px]">
                            <div className="flex flex-col items-center">
                              <span>Test 1</span>
                              <span className="text-xs text-muted-foreground">(5)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[100px]">
                            <div className="flex flex-col items-center">
                              <span>Test 2</span>
                              <span className="text-xs text-muted-foreground">(5)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[100px]">
                            <div className="flex flex-col items-center">
                              <span>Regularity</span>
                              <span className="text-xs text-muted-foreground">(5)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[80px]">
                            <div className="flex flex-col items-center">
                              <span>Total</span>
                              <span className="text-xs text-muted-foreground">(25)</span>
                            </div>
                          </TableHead>
                          <TableHead className="text-center w-[100px]">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {isLoading ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                              Loading students...
                            </TableCell>
                          </TableRow>
                        ) : students?.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                              No students found in this batch
                            </TableCell>
                          </TableRow>
                        ) : (
                          students?.map((student) => {
                            const marks = editedMarks[student.id] || student.marks;
                            const total = marks.task1 + marks.task2 + marks.test1 + marks.test2 + marks.regularity;
                            
                            return (
                              <TableRow key={student.id}>
                                <TableCell>
                                  <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-medium">
                                      {student.full_name.charAt(0)}
                                    </div>
                                    <div>
                                      <p className="font-medium text-foreground">{student.full_name}</p>
                                      <p className="text-xs text-muted-foreground">{student.roll_number}</p>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Input
                                    type="number"
                                    value={marks.task1}
                                    onChange={(e) => handleMarkChange(student.id, 'task1', e.target.value)}
                                    className="w-16 text-center mx-auto"
                                    min="0"
                                    max="5"
                                  />
                                </TableCell>
                                <TableCell className="text-center">
                                  <Input
                                    type="number"
                                    value={marks.task2}
                                    onChange={(e) => handleMarkChange(student.id, 'task2', e.target.value)}
                                    className="w-16 text-center mx-auto"
                                    min="0"
                                    max="5"
                                  />
                                </TableCell>
                                <TableCell className="text-center">
                                  <Input
                                    type="number"
                                    value={marks.test1}
                                    onChange={(e) => handleMarkChange(student.id, 'test1', e.target.value)}
                                    className="w-16 text-center mx-auto"
                                    min="0"
                                    max="5"
                                  />
                                </TableCell>
                                <TableCell className="text-center">
                                  <Input
                                    type="number"
                                    value={marks.test2}
                                    onChange={(e) => handleMarkChange(student.id, 'test2', e.target.value)}
                                    className="w-16 text-center mx-auto"
                                    min="0"
                                    max="5"
                                  />
                                </TableCell>
                                <TableCell className="text-center">
                                  <Input
                                    type="number"
                                    value={marks.regularity}
                                    onChange={(e) => handleMarkChange(student.id, 'regularity', e.target.value)}
                                    className="w-16 text-center mx-auto"
                                    min="0"
                                    max="5"
                                  />
                                </TableCell>
                                <TableCell className="text-center">
                                  <span className={`font-bold text-lg ${total >= 20 ? 'text-green-600' : total >= 15 ? 'text-yellow-600' : 'text-red-600'}`}>
                                    {total}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center">
                                  <motion.div whileTap={{ scale: 0.95 }}>
                                    <Button
                                      size="sm"
                                      onClick={() => saveMarks(student.id)}
                                      disabled={savingStudent === student.id}
                                      className={`gap-1.5 min-w-[90px] transition-all duration-500 ${
                                        savedInternalMarks[student.id] 
                                          ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 border-emerald-400/50' 
                                          : 'bg-primary hover:bg-primary/90'
                                      }`}
                                    >
                                      <AnimatePresence mode="wait">
                                        {savingStudent === student.id ? (
                                          <motion.div
                                            key="saving"
                                            initial={{ opacity: 0, scale: 0.5 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className="flex items-center gap-1.5"
                                          >
                                            <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span className="text-xs">Saving</span>
                                          </motion.div>
                                        ) : savedInternalMarks[student.id] ? (
                                          <motion.div
                                            key="saved"
                                            initial={{ opacity: 0, scale: 0.5 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className="flex items-center gap-1.5"
                                          >
                                            <motion.div
                                              initial={{ scale: 0, rotate: -180 }}
                                              animate={{ scale: 1, rotate: 0 }}
                                              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                                            >
                                              <CheckCircle className="h-4 w-4" />
                                            </motion.div>
                                            <span className="text-xs font-semibold">Saved</span>
                                          </motion.div>
                                        ) : (
                                          <motion.div
                                            key="save"
                                            initial={{ opacity: 0, scale: 0.5 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className="flex items-center gap-1.5"
                                          >
                                            <Save className="h-3.5 w-3.5" />
                                            <span className="text-xs">Save</span>
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </Button>
                                  </motion.div>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </TabsContent>

              {/* Test Performance Tab */}
              <TabsContent value="tests" className="space-y-4">
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-border flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-primary" />
                        Test Performance
                      </h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        Manage tests and record student scores
                      </p>
                    </div>
                    
                    <Dialog open={isAddTestDialogOpen} onOpenChange={setIsAddTestDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="gap-2">
                          <Plus className="h-4 w-4" />
                          Add Test
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Test</DialogTitle>
                        </DialogHeader>
                        
                        <Form {...testForm}>
                          <form onSubmit={testForm.handleSubmit((data) => addTestMutation.mutate(data))} className="space-y-4">
                            <FormField
                              control={testForm.control}
                              name="testName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Test Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., Mid Term, Quiz 1" {...field} />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={testForm.control}
                              name="maxMarks"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Maximum Marks</FormLabel>
                                  <FormControl>
                                    <Input 
                                      type="number" 
                                      placeholder="25" 
                                      {...field} 
                                      onChange={(e) => field.onChange(Number(e.target.value))}
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            
                            <div className="flex justify-end gap-2">
                              <DialogClose asChild>
                                <Button variant="outline">Cancel</Button>
                              </DialogClose>
                              <Button type="submit">Add Test</Button>
                            </div>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {/* Tests List */}
                  {(!tests || tests.length === 0) ? (
                    <div className="p-12 text-center">
                      <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No tests created yet</p>
                      <p className="text-sm text-muted-foreground mt-1">Click "Add Test" to create your first test</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {tests.map((test) => (
                        <div key={test.id} className="p-4">
                          <div 
                            className="flex items-center justify-between cursor-pointer"
                            onClick={() => setExpandedStudent(expandedStudent === test.id ? null : test.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                <BookOpen className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">{test.test_name}</p>
                                <p className="text-sm text-muted-foreground">Max Marks: {test.max_marks}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditTest(test);
                                }}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteTest(test);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                              {expandedStudent === test.id ? (
                                <ChevronUp className="h-5 w-5 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-5 w-5 text-muted-foreground" />
                              )}
                            </div>
                          </div>

                          <AnimatePresence>
                            {expandedStudent === test.id && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-4 border border-border rounded-xl overflow-hidden">
                                  <Table>
                                    <TableHeader>
                                      <TableRow className="bg-muted/50">
                                        <TableHead>Student</TableHead>
                                        <TableHead className="text-center w-[120px]">Marks ({test.max_marks})</TableHead>
                                        <TableHead className="text-center w-[100px]">Action</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {students?.map((student) => (
                                        <TableRow key={student.id}>
                                          <TableCell>
                                            <div className="flex items-center gap-3">
                                              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground text-sm">
                                                {student.full_name.charAt(0)}
                                              </div>
                                              <span className="font-medium">{student.full_name}</span>
                                            </div>
                                          </TableCell>
                                          <TableCell className="text-center">
                                            <Input
                                              type="number"
                                              value={testResults[test.id]?.[student.id] ?? 0}
                                              onChange={(e) => handleTestResultChange(test.id, student.id, e.target.value)}
                                              className="w-20 text-center mx-auto"
                                              min="0"
                                              max={test.max_marks}
                                            />
                                          </TableCell>
                                          <TableCell className="text-center">
                                            {savedTestResults[test.id]?.[student.id] ? (
                                              <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700 text-white"
                                                onClick={() => saveTestResult(test.id, student.id, testResults[test.id]?.[student.id] ?? 0)}
                                              >
                                                <CheckCircle className="h-3 w-3" />
                                              </Button>
                                            ) : (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => saveTestResult(test.id, student.id, testResults[test.id]?.[student.id] ?? 0)}
                                              >
                                                <Save className="h-3 w-3" />
                                              </Button>
                                            )}
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Edit Test Dialog */}
                <Dialog open={isEditTestDialogOpen} onOpenChange={setIsEditTestDialogOpen}>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Edit Test</DialogTitle>
                    </DialogHeader>
                    
                    <Form {...editTestForm}>
                      <form onSubmit={editTestForm.handleSubmit((data) => 
                        updateTestMutation.mutate({ id: editingTest!.id, ...data })
                      )} className="space-y-4">
                        <FormField
                          control={editTestForm.control}
                          name="testName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Test Name</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g., Mid Term, Quiz 1" {...field} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={editTestForm.control}
                          name="maxMarks"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Maximum Marks</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="25" 
                                  {...field} 
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        
                        <div className="flex justify-end gap-2">
                          <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                          </DialogClose>
                          <Button type="submit">Update Test</Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>

                {/* Delete Test Confirmation Dialog */}
                <AlertDialog open={isDeleteTestDialogOpen} onOpenChange={setIsDeleteTestDialogOpen}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-destructive" />
                        Delete Test
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "<strong>{testToDelete?.test_name}</strong>"? 
                        This will permanently remove all student marks associated with this test. 
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={() => setTestToDelete(null)}>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={confirmDeleteTest}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete Test
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TabsContent>

              {/* Track Performance Tab */}
              <TabsContent value="analytics" className="space-y-6">
                {(!tests || tests.length === 0) ? (
                  <div className="bg-card border border-border rounded-2xl p-12 text-center">
                    <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No test data available</p>
                    <p className="text-sm text-muted-foreground mt-1">Create tests and add results to see performance analytics</p>
                  </div>
                ) : (
                  <>
                    {/* Class Average Performance */}
                    <div className="bg-card border border-border rounded-2xl p-5">
                      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        Class Average Performance
                      </h3>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={getPerformanceData()}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                            <XAxis dataKey="name" className="text-muted-foreground" />
                            <YAxis className="text-muted-foreground" />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--card))', 
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px'
                              }}
                            />
                            <Legend />
                            <Bar dataKey="average" fill="hsl(var(--primary))" name="Average Marks" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="maxMarks" fill="hsl(var(--muted))" name="Max Marks" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Student Performance Comparison */}
                    <div className="bg-card border border-border rounded-2xl p-5">
                      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        Student Performance Across Tests
                      </h3>
                      <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={getStudentPerformanceData()}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                            <XAxis dataKey="name" className="text-muted-foreground" />
                            <YAxis className="text-muted-foreground" />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--card))', 
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px'
                              }}
                            />
                            <Legend />
                            {tests.map((test, index) => (
                              <Line 
                                key={test.id}
                                type="monotone" 
                                dataKey={test.test_name} 
                                stroke={`hsl(${(index * 60) % 360}, 70%, 50%)`}
                                strokeWidth={2}
                                dot={{ r: 4 }}
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Performance Summary Table */}
                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                      <div className="p-5 border-b border-border">
                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                          <ClipboardList className="h-5 w-5 text-primary" />
                          Performance Summary
                        </h3>
                      </div>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/50">
                              <TableHead>Student</TableHead>
                              {tests.map(test => (
                                <TableHead key={test.id} className="text-center">
                                  {test.test_name} ({test.max_marks})
                                </TableHead>
                              ))}
                              <TableHead className="text-center">Average %</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {students?.map((student) => {
                              const studentTestResults = tests.map(test => ({
                                marks: testResults[test.id]?.[student.id] ?? 0,
                                maxMarks: test.max_marks
                              }));
                              const totalPercentage = studentTestResults.reduce((sum, r) => 
                                sum + (r.maxMarks > 0 ? (r.marks / r.maxMarks) * 100 : 0), 0
                              ) / (tests.length || 1);

                              return (
                                <TableRow key={student.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-3">
                                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                                        {student.full_name.charAt(0)}
                                      </div>
                                      <span className="font-medium">{student.full_name}</span>
                                    </div>
                                  </TableCell>
                                  {tests.map(test => {
                                    const marks = testResults[test.id]?.[student.id] ?? 0;
                                    const percentage = test.max_marks > 0 ? (marks / test.max_marks) * 100 : 0;
                                    return (
                                      <TableCell key={test.id} className="text-center">
                                        <span className={`font-medium ${percentage >= 80 ? 'text-green-600' : percentage >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                                          {marks}
                                        </span>
                                      </TableCell>
                                    );
                                  })}
                                  <TableCell className="text-center">
                                    <span className={`font-bold ${totalPercentage >= 80 ? 'text-green-600' : totalPercentage >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                                      {totalPercentage.toFixed(1)}%
                                    </span>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Marks;