import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap, Plus, Trash2, Edit3, Save, X, BookOpen,
  Users, AlertTriangle, ChevronRight, Award, FileText, Loader2,
  CheckCircle2, XCircle, MinusCircle, ArrowRight, Search
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { BatchSelector } from "@/components/BatchSelector";

type ResultTab = 'subjects' | 'track' | 'arrears';

interface Subject {
  id: string;
  semester_id: string;
  subject_name: string;
  subject_code: string;
  internal_marks_max: number;
  external_marks_max: number;
  total_marks_max: number;
  internal_passing: number;
  external_passing: number;
}

interface SemesterResult {
  id: string;
  student_id: string;
  subject_id: string;
  semester_id: string;
  internal_marks: number;
  external_marks: number;
  total_marks: number;
  status: string;
  is_arrear: boolean;
  arrear_from_semester_id: string | null;
}

const Results = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [activeTab, setActiveTab] = useState<ResultTab>('subjects');
  const [addSemesterOpen, setAddSemesterOpen] = useState(false);
  const [newSemNumber, setNewSemNumber] = useState("");
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({
    subject_name: "", subject_code: "",
    internal_marks_max: 40, external_marks_max: 60, total_marks_max: 100,
    internal_passing: 20, external_passing: 30,
  });
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [studentResultsOpen, setStudentResultsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [marksEntry, setMarksEntry] = useState<Record<string, { internal: string; external: string; status: string }>>({});

  // Fetch semesters for selected batch
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data, error } = await supabase
        .from('semesters')
        .select('*')
        .eq('batch_id', selectedBatchId)
        .order('semester_number');
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBatchId,
  });

  // Fetch subjects for selected semester
  const { data: subjects = [] } = useQuery({
    queryKey: ['semester_subjects', selectedSemester],
    queryFn: async () => {
      if (!selectedSemester) return [];
      const { data, error } = await supabase
        .from('semester_subjects')
        .select('*')
        .eq('semester_id', selectedSemester)
        .order('subject_code');
      if (error) throw error;
      return data as Subject[];
    },
    enabled: !!selectedSemester,
  });

  // Fetch students for selected batch
  const { data: students = [] } = useQuery({
    queryKey: ['batch_students', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('batch_id', selectedBatchId)
        .eq('status', 'active')
        .order('roll_number');
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBatchId,
  });

  // Fetch results for selected semester
  const { data: results = [] } = useQuery({
    queryKey: ['semester_results', selectedSemester],
    queryFn: async () => {
      if (!selectedSemester) return [];
      const { data, error } = await supabase
        .from('semester_results')
        .select('*')
        .eq('semester_id', selectedSemester);
      if (error) throw error;
      return data as SemesterResult[];
    },
    enabled: !!selectedSemester,
  });

  // Fetch ALL results for a student (for track results dialog)
  const { data: allStudentResults = [] } = useQuery({
    queryKey: ['student_all_results', selectedStudentId, selectedBatchId],
    queryFn: async () => {
      if (!selectedStudentId || !selectedBatchId) return [];
      const semIds = semesters.map(s => s.id);
      if (semIds.length === 0) return [];
      const { data, error } = await supabase
        .from('semester_results')
        .select('*, semester_subjects(*), semesters(*)')
        .eq('student_id', selectedStudentId)
        .in('semester_id', semIds);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedStudentId && !!selectedBatchId && semesters.length > 0,
  });

  // Add semester
  const addSemester = useMutation({
    mutationFn: async (semNum: number) => {
      const { error } = await supabase.from('semesters').insert({
        batch_id: selectedBatchId,
        semester_number: semNum,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semesters', selectedBatchId] });
      setAddSemesterOpen(false);
      setNewSemNumber("");
      toast({ title: "Semester added successfully" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  // Add/Update subject
  const saveSubject = useMutation({
    mutationFn: async () => {
      const payload = { ...subjectForm, semester_id: selectedSemester };
      if (editingSubject) {
        const { error } = await supabase.from('semester_subjects').update(payload).eq('id', editingSubject.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('semester_subjects').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_subjects', selectedSemester] });
      setAddSubjectOpen(false);
      setEditingSubject(null);
      resetSubjectForm();
      toast({ title: editingSubject ? "Subject updated" : "Subject added" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  // Delete subject
  const deleteSubject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('semester_subjects').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_subjects', selectedSemester] });
      toast({ title: "Subject deleted" });
    },
  });

  // Save marks for a student
  const saveMarks = useMutation({
    mutationFn: async ({ studentId, entries }: { studentId: string; entries: Record<string, { internal: string; external: string; status: string }> }) => {
      for (const [subjectId, entry] of Object.entries(entries)) {
        const subject = subjects.find(s => s.id === subjectId);
        if (!subject) continue;
        const internal = parseFloat(entry.internal) || 0;
        const external = parseFloat(entry.external) || 0;
        const total = internal + external;

        // Check if result exists
        const existing = results.find(r => r.student_id === studentId && r.subject_id === subjectId);
        const payload = {
          student_id: studentId,
          subject_id: subjectId,
          semester_id: selectedSemester,
          internal_marks: internal,
          external_marks: external,
          total_marks: total,
          status: entry.status,
          is_arrear: entry.status !== 'pass',
        };

        if (existing) {
          const { error } = await supabase.from('semester_results').update(payload).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('semester_results').insert(payload);
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_results', selectedSemester] });
      toast({ title: "Marks saved successfully", description: "Results have been updated" });
    },
    onError: (err: any) => {
      toast({ title: "Error saving marks", description: err.message, variant: "destructive" });
    },
  });

  // Propagate arrears to next semester
  const propagateArrears = useMutation({
    mutationFn: async () => {
      const currentSem = semesters.find(s => s.id === selectedSemester);
      if (!currentSem) return;
      const nextSem = semesters.find(s => s.semester_number === currentSem.semester_number + 1);
      if (!nextSem) {
        throw new Error("No next semester found. Create the next semester first.");
      }

      const failedResults = results.filter(r => r.status !== 'pass');
      for (const fr of failedResults) {
        // Check if arrear already exists in next semester
        const { data: existing } = await supabase
          .from('semester_results')
          .select('id')
          .eq('student_id', fr.student_id)
          .eq('subject_id', fr.subject_id)
          .eq('semester_id', nextSem.id)
          .eq('is_arrear', true)
          .maybeSingle();

        if (!existing) {
          await supabase.from('semester_results').insert({
            student_id: fr.student_id,
            subject_id: fr.subject_id,
            semester_id: nextSem.id,
            internal_marks: 0,
            external_marks: 0,
            total_marks: 0,
            status: fr.status,
            is_arrear: true,
            arrear_from_semester_id: selectedSemester,
          });
        }
      }
    },
    onSuccess: () => {
      toast({ title: "Arrears propagated to next semester" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const resetSubjectForm = () => {
    setSubjectForm({
      subject_name: "", subject_code: "",
      internal_marks_max: 40, external_marks_max: 60, total_marks_max: 100,
      internal_passing: 20, external_passing: 30,
    });
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectForm({
      subject_name: subject.subject_name,
      subject_code: subject.subject_code,
      internal_marks_max: subject.internal_marks_max,
      external_marks_max: subject.external_marks_max,
      total_marks_max: subject.total_marks_max,
      internal_passing: subject.internal_passing,
      external_passing: subject.external_passing,
    });
    setAddSubjectOpen(true);
  };

  const getStudentResult = (studentId: string, subjectId: string) => {
    return results.find(r => r.student_id === studentId && r.subject_id === subjectId);
  };

  const arrearResults = results.filter(r => r.status !== 'pass');
  const arrearStudentIds = [...new Set(arrearResults.map(r => r.student_id))];
  const arrearStudents = students.filter(s => arrearStudentIds.includes(s.id));

  const filteredStudents = students.filter(s =>
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStudent = students.find(s => s.id === selectedStudentId);

  const statusIcon = (status: string) => {
    if (status === 'pass') return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    if (status === 'fail_ra') return <XCircle className="h-4 w-4 text-red-500" />;
    return <MinusCircle className="h-4 w-4 text-amber-500" />;
  };

  const statusBadge = (status: string) => {
    if (status === 'pass') return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20">PASS</Badge>;
    if (status === 'fail_ra') return <Badge className="bg-red-500/15 text-red-600 border-red-500/30 hover:bg-red-500/20">RA</Badge>;
    return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30 hover:bg-amber-500/20">AAA</Badge>;
  };

  const tabs: { key: ResultTab; label: string; icon: any }[] = [
    { key: 'subjects', label: 'Subjects', icon: BookOpen },
    { key: 'track', label: 'Track Results', icon: Award },
    { key: 'arrears', label: 'Arrears', icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="relative px-6 py-8 space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20">
              <GraduationCap className="h-7 w-7 text-violet-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Results</h1>
              <p className="text-muted-foreground text-sm">Semester-wise examination results & arrear tracking</p>
            </div>
          </div>
        </motion.div>

        {/* Batch Selector */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <BatchSelector onSelectBatch={(id) => { setSelectedBatchId(id); setSelectedSemester(""); }} title="Select Batch" description="Choose a batch to manage results" />
        </motion.div>

        {selectedBatchId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="space-y-6">
            {/* Semester Pills */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Semesters</span>
              {semesters.map(sem => (
                <motion.button
                  key={sem.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedSemester(sem.id)}
                  className={cn(
                    "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border",
                    selectedSemester === sem.id
                      ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white border-violet-500 shadow-lg shadow-violet-500/25"
                      : "bg-card border-border/50 text-muted-foreground hover:text-foreground hover:border-violet-500/50"
                  )}
                >
                  Sem {sem.semester_number}
                </motion.button>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAddSemesterOpen(true)}
                className="rounded-xl border-dashed border-violet-500/40 text-violet-500 hover:bg-violet-500/10"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Semester
              </Button>
            </div>

            {selectedSemester && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                {/* Tab Navigation */}
                <div className="flex gap-2 p-1.5 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50">
                  {tabs.map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300",
                        activeTab === tab.key
                          ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <tab.icon className="h-4 w-4" />
                      {tab.label}
                      {tab.key === 'arrears' && arrearResults.length > 0 && (
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-bold">
                          {arrearResults.length}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* SUBJECTS TAB */}
                {activeTab === 'subjects' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-foreground">Subjects</h3>
                      <Button onClick={() => { resetSubjectForm(); setEditingSubject(null); setAddSubjectOpen(true); }}
                        className="bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25 hover:shadow-xl">
                        <Plus className="h-4 w-4 mr-2" /> Add Subject
                      </Button>
                    </div>

                    {subjects.length === 0 ? (
                      <div className="text-center py-16 glass-card rounded-2xl">
                        <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                        <p className="text-muted-foreground">No subjects added yet</p>
                      </div>
                    ) : (
                      <div className="glass-card rounded-2xl overflow-hidden border border-border/30">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30 hover:bg-muted/30">
                              <TableHead className="font-bold">Code</TableHead>
                              <TableHead className="font-bold">Subject Name</TableHead>
                              <TableHead className="font-bold text-center">Internal</TableHead>
                              <TableHead className="font-bold text-center">External</TableHead>
                              <TableHead className="font-bold text-center">Total</TableHead>
                              <TableHead className="font-bold text-center">Int Pass</TableHead>
                              <TableHead className="font-bold text-center">Ext Pass</TableHead>
                              <TableHead className="font-bold text-center">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {subjects.map(sub => (
                              <TableRow key={sub.id} className="hover:bg-violet-500/5">
                                <TableCell className="font-mono font-semibold text-violet-500">{sub.subject_code}</TableCell>
                                <TableCell className="font-medium">{sub.subject_name}</TableCell>
                                <TableCell className="text-center">{sub.internal_marks_max}</TableCell>
                                <TableCell className="text-center">{sub.external_marks_max}</TableCell>
                                <TableCell className="text-center font-semibold">{sub.total_marks_max}</TableCell>
                                <TableCell className="text-center text-amber-500">{sub.internal_passing}</TableCell>
                                <TableCell className="text-center text-amber-500">{sub.external_passing}</TableCell>
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <Button size="sm" variant="ghost" onClick={() => openEditSubject(sub)}
                                      className="h-8 w-8 p-0 hover:bg-violet-500/10 text-violet-500">
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => deleteSubject.mutate(sub.id)}
                                      className="h-8 w-8 p-0 hover:bg-red-500/10 text-red-500">
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Marks Entry Section */}
                    {subjects.length > 0 && students.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                          <FileText className="h-5 w-5 text-violet-500" />
                          Enter Marks
                        </h3>
                        <div className="glass-card rounded-2xl overflow-hidden border border-border/30">
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-muted/30 hover:bg-muted/30">
                                  <TableHead className="font-bold sticky left-0 bg-muted/30 z-10">Roll No</TableHead>
                                  <TableHead className="font-bold sticky left-[100px] bg-muted/30 z-10">Name</TableHead>
                                  {subjects.map(sub => (
                                    <TableHead key={sub.id} className="font-bold text-center min-w-[280px]" colSpan={3}>
                                      {sub.subject_code}
                                    </TableHead>
                                  ))}
                                  <TableHead className="font-bold text-center">Save</TableHead>
                                </TableRow>
                                <TableRow className="bg-muted/20 hover:bg-muted/20">
                                  <TableHead className="sticky left-0 bg-muted/20 z-10"></TableHead>
                                  <TableHead className="sticky left-[100px] bg-muted/20 z-10"></TableHead>
                                  {subjects.map(sub => (
                                    <React.Fragment key={sub.id}>
                                      <TableHead className="text-center text-xs">Internal</TableHead>
                                      <TableHead className="text-center text-xs">External</TableHead>
                                      <TableHead className="text-center text-xs">Status</TableHead>
                                    </React.Fragment>
                                  ))}
                                  <TableHead></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {filteredStudents.map(student => (
                                  <TableRow key={student.id} className="hover:bg-violet-500/5">
                                    <TableCell className="font-mono text-sm sticky left-0 bg-card z-10">{student.roll_number}</TableCell>
                                    <TableCell className="font-medium sticky left-[100px] bg-card z-10">{student.full_name}</TableCell>
                                    {subjects.map(sub => {
                                      const existing = getStudentResult(student.id, sub.id);
                                      const key = `${student.id}-${sub.id}`;
                                      const entry = marksEntry[key] || {
                                        internal: existing?.internal_marks?.toString() || '',
                                        external: existing?.external_marks?.toString() || '',
                                        status: existing?.status || 'pass',
                                      };
                                      return (
                                        <React.Fragment key={sub.id}>
                                          <TableCell className="text-center p-1">
                                            <Input
                                              type="number"
                                              value={entry.internal}
                                              onChange={(e) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, internal: e.target.value } }))}
                                              className="h-8 w-16 mx-auto text-center text-sm"
                                              max={sub.internal_marks_max}
                                              min={0}
                                            />
                                          </TableCell>
                                          <TableCell className="text-center p-1">
                                            <Input
                                              type="number"
                                              value={entry.external}
                                              onChange={(e) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, external: e.target.value } }))}
                                              className="h-8 w-16 mx-auto text-center text-sm"
                                              max={sub.external_marks_max}
                                              min={0}
                                            />
                                          </TableCell>
                                          <TableCell className="text-center p-1">
                                            <select
                                              value={entry.status}
                                              onChange={(e) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, status: e.target.value } }))}
                                              className="h-8 px-2 rounded-md border border-border bg-background text-xs font-medium"
                                            >
                                              <option value="pass">PASS</option>
                                              <option value="fail_ra">RA</option>
                                              <option value="absent_aaa">AAA</option>
                                            </select>
                                          </TableCell>
                                        </React.Fragment>
                                      );
                                    })}
                                    <TableCell className="text-center">
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          const entries: Record<string, any> = {};
                                          subjects.forEach(sub => {
                                            const key = `${student.id}-${sub.id}`;
                                            const existing = getStudentResult(student.id, sub.id);
                                            entries[sub.id] = marksEntry[key] || {
                                              internal: existing?.internal_marks?.toString() || '0',
                                              external: existing?.external_marks?.toString() || '0',
                                              status: existing?.status || 'pass',
                                            };
                                          });
                                          saveMarks.mutate({ studentId: student.id, entries });
                                        }}
                                        className="h-8 bg-emerald-500 hover:bg-emerald-600 text-white"
                                        disabled={saveMarks.isPending}
                                      >
                                        <Save className="h-3 w-3" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* TRACK RESULTS TAB */}
                {activeTab === 'track' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search students..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10 bg-card border-border/50 rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredStudents.map(student => {
                        const studentResults = results.filter(r => r.student_id === student.id);
                        const passed = studentResults.filter(r => r.status === 'pass').length;
                        const total = studentResults.length;

                        return (
                          <motion.div
                            key={student.id}
                            whileHover={{ y: -4, scale: 1.01 }}
                            className="glass-card rounded-2xl p-5 border border-border/30 cursor-pointer hover:border-violet-500/40 transition-all duration-300"
                            onClick={() => { setSelectedStudentId(student.id); setStudentResultsOpen(true); }}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <p className="font-bold text-foreground">{student.full_name}</p>
                                <p className="text-sm text-muted-foreground font-mono">{student.roll_number}</p>
                              </div>
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </div>
                            {total > 0 ? (
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className={cn("h-full rounded-full transition-all", passed === total ? "bg-emerald-500" : "bg-amber-500")}
                                    style={{ width: `${(passed / total) * 100}%` }}
                                  />
                                </div>
                                <span className="text-xs font-semibold text-muted-foreground">{passed}/{total}</span>
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">No results yet</p>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* ARREARS TAB */}
                {activeTab === 'arrears' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                        Arrear Students ({arrearStudents.length})
                      </h3>
                      <Button
                        onClick={() => propagateArrears.mutate()}
                        disabled={propagateArrears.isPending || arrearResults.length === 0}
                        className="bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg"
                      >
                        <ArrowRight className="h-4 w-4 mr-2" />
                        Carry Forward to Next Sem
                      </Button>
                    </div>

                    {arrearStudents.length === 0 ? (
                      <div className="text-center py-16 glass-card rounded-2xl">
                        <CheckCircle2 className="h-12 w-12 mx-auto text-emerald-500/40 mb-4" />
                        <p className="text-muted-foreground">No arrears! All students passed.</p>
                      </div>
                    ) : (
                      <div className="glass-card rounded-2xl overflow-hidden border border-red-500/20">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-red-500/5 hover:bg-red-500/5">
                              <TableHead className="font-bold">Roll No</TableHead>
                              <TableHead className="font-bold">Name</TableHead>
                              <TableHead className="font-bold">Subject</TableHead>
                              <TableHead className="font-bold text-center">Internal</TableHead>
                              <TableHead className="font-bold text-center">External</TableHead>
                              <TableHead className="font-bold text-center">Total</TableHead>
                              <TableHead className="font-bold text-center">Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {arrearResults.map(ar => {
                              const student = students.find(s => s.id === ar.student_id);
                              const subject = subjects.find(s => s.id === ar.subject_id);
                              return (
                                <TableRow key={ar.id} className="hover:bg-red-500/5">
                                  <TableCell className="font-mono text-sm">{student?.roll_number}</TableCell>
                                  <TableCell className="font-medium">{student?.full_name}</TableCell>
                                  <TableCell>
                                    <span className="text-violet-500 font-mono text-sm">{subject?.subject_code}</span>
                                    <span className="text-muted-foreground ml-2 text-sm">{subject?.subject_name}</span>
                                  </TableCell>
                                  <TableCell className="text-center">{ar.internal_marks}</TableCell>
                                  <TableCell className="text-center">{ar.external_marks}</TableCell>
                                  <TableCell className="text-center font-semibold">{ar.total_marks}</TableCell>
                                  <TableCell className="text-center">{statusBadge(ar.status)}</TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </div>

      {/* Add Semester Dialog */}
      <Dialog open={addSemesterOpen} onOpenChange={setAddSemesterOpen}>
        <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
          <DialogHeader>
            <DialogTitle className="gradient-text">Add Semester</DialogTitle>
            <DialogDescription>Create a new semester for this batch</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Semester Number</Label>
              <Input
                type="number"
                value={newSemNumber}
                onChange={(e) => setNewSemNumber(e.target.value)}
                placeholder="e.g. 1, 2, 3..."
                min={1}
                max={10}
              />
            </div>
            <Button
              onClick={() => addSemester.mutate(parseInt(newSemNumber))}
              disabled={!newSemNumber || addSemester.isPending}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white"
            >
              {addSemester.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Semester"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Subject Dialog */}
      <Dialog open={addSubjectOpen} onOpenChange={(open) => { setAddSubjectOpen(open); if (!open) { setEditingSubject(null); resetSubjectForm(); } }}>
        <DialogContent className="sm:max-w-lg glass-card-premium border-border/50">
          <DialogHeader>
            <DialogTitle className="gradient-text">{editingSubject ? "Edit Subject" : "Add Subject"}</DialogTitle>
            <DialogDescription>Enter subject details and marking scheme</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Subject Name</Label>
                <Input value={subjectForm.subject_name} onChange={(e) => setSubjectForm(p => ({ ...p, subject_name: e.target.value }))} placeholder="e.g. Data Structures" />
              </div>
              <div className="space-y-2">
                <Label>Subject Code</Label>
                <Input value={subjectForm.subject_code} onChange={(e) => setSubjectForm(p => ({ ...p, subject_code: e.target.value }))} placeholder="e.g. CS201" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Internal Max</Label>
                <Input type="number" value={subjectForm.internal_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, internal_marks_max: parseInt(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-2">
                <Label>External Max</Label>
                <Input type="number" value={subjectForm.external_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, external_marks_max: parseInt(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-2">
                <Label>Total Max</Label>
                <Input type="number" value={subjectForm.total_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, total_marks_max: parseInt(e.target.value) || 0 }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Internal Passing</Label>
                <Input type="number" value={subjectForm.internal_passing} onChange={(e) => setSubjectForm(p => ({ ...p, internal_passing: parseInt(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-2">
                <Label>External Passing</Label>
                <Input type="number" value={subjectForm.external_passing} onChange={(e) => setSubjectForm(p => ({ ...p, external_passing: parseInt(e.target.value) || 0 }))} />
              </div>
            </div>
            <Button
              onClick={() => saveSubject.mutate()}
              disabled={!subjectForm.subject_name || !subjectForm.subject_code || saveSubject.isPending}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white"
            >
              {saveSubject.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : editingSubject ? "Update Subject" : "Add Subject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Student Results Dialog - University Style */}
      <Dialog open={studentResultsOpen} onOpenChange={(open) => { setStudentResultsOpen(open); if (!open) setSelectedStudentId(""); }}>
        <DialogContent className="sm:max-w-3xl glass-card-premium border-border/50 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="text-center space-y-3 pb-4 border-b border-border/30">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/10 text-violet-500 text-sm font-semibold">
                <Award className="h-4 w-4" />
                Examination Results
              </div>
              <DialogTitle className="text-2xl font-bold gradient-text">
                {selectedStudent?.full_name}
              </DialogTitle>
              <DialogDescription className="font-mono text-base">
                Roll Number: {selectedStudent?.roll_number}
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-6 pt-4">
            {semesters.map(sem => {
              const semResults = allStudentResults.filter((r: any) => r.semester_id === sem.id && !r.is_arrear);
              const arrResults = allStudentResults.filter((r: any) => r.semester_id === sem.id && r.is_arrear);
              if (semResults.length === 0 && arrResults.length === 0) return null;

              return (
                <div key={sem.id} className="space-y-3">
                  <h4 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center text-violet-500 font-bold text-sm">
                      {sem.semester_number}
                    </div>
                    Semester {sem.semester_number}
                  </h4>

                  <div className="rounded-xl overflow-hidden border border-border/30">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-violet-500/5 hover:bg-violet-500/5">
                          <TableHead className="font-bold">Code</TableHead>
                          <TableHead className="font-bold">Subject</TableHead>
                          <TableHead className="font-bold text-center">Internal</TableHead>
                          <TableHead className="font-bold text-center">External</TableHead>
                          <TableHead className="font-bold text-center">Total</TableHead>
                          <TableHead className="font-bold text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {semResults.map((r: any) => (
                          <TableRow key={r.id}>
                            <TableCell className="font-mono text-violet-500 font-semibold">{r.semester_subjects?.subject_code}</TableCell>
                            <TableCell className="font-medium">{r.semester_subjects?.subject_name}</TableCell>
                            <TableCell className="text-center">{r.internal_marks}</TableCell>
                            <TableCell className="text-center">{r.external_marks}</TableCell>
                            <TableCell className="text-center font-bold">{r.total_marks}</TableCell>
                            <TableCell className="text-center">{statusBadge(r.status)}</TableCell>
                          </TableRow>
                        ))}
                        {arrResults.length > 0 && (
                          <>
                            <TableRow>
                              <TableCell colSpan={6} className="bg-red-500/5 text-red-500 font-semibold text-sm py-2">
                                <AlertTriangle className="h-3.5 w-3.5 inline mr-2" />
                                Arrear Papers
                              </TableCell>
                            </TableRow>
                            {arrResults.map((r: any) => (
                              <TableRow key={r.id} className="bg-red-500/5">
                                <TableCell className="font-mono text-red-500 font-semibold">{r.semester_subjects?.subject_code}</TableCell>
                                <TableCell className="font-medium">{r.semester_subjects?.subject_name}</TableCell>
                                <TableCell className="text-center">{r.internal_marks}</TableCell>
                                <TableCell className="text-center">{r.external_marks}</TableCell>
                                <TableCell className="text-center font-bold">{r.total_marks}</TableCell>
                                <TableCell className="text-center">{statusBadge(r.status)}</TableCell>
                              </TableRow>
                            ))}
                          </>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Results;
