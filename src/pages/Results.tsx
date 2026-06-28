import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3, Plus, Trash2, Edit3, Save, X, BookOpen,
  Users, AlertTriangle, ChevronRight, Award, FileText, Loader2,
  CheckCircle2, XCircle, MinusCircle, ArrowRight, Search, ChevronLeft,
  Hash, GraduationCap, TrendingUp
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { BatchSelector } from "@/components/BatchSelector";

type ViewMode = 'batches' | 'semesters' | 'subjects' | 'marks' | 'track' | 'arrears';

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
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>('batches');
  const [addSemesterOpen, setAddSemesterOpen] = useState(false);
  const [newSemNumber, setNewSemNumber] = useState("");
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({
    subject_name: "", subject_code: "",
    internal_marks_max: 40, external_marks_max: 60, total_marks_max: 100,
    internal_passing: 20, external_passing: 30,
  });
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentResultsOpen, setStudentResultsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [marksEntry, setMarksEntry] = useState<Record<string, { internal: string; external: string; status: string }>>({});
  const [savingAll, setSavingAll] = useState(false);

  // Fetch semesters
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data, error } = await supabase.from('semesters').select('*').eq('batch_id', selectedBatchId).order('semester_number');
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
      const { data, error } = await supabase.from('semester_subjects').select('*').eq('semester_id', selectedSemester).order('subject_code');
      if (error) throw error;
      return data as Subject[];
    },
    enabled: !!selectedSemester,
  });

  // Fetch students
  const { data: students = [] } = useQuery({
    queryKey: ['batch_students', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data, error } = await supabase.from('students').select('*').eq('batch_id', selectedBatchId).eq('status', 'active').order('roll_number');
      if (error) throw error;
      const { sortByRollTail } = await import('@/lib/sortStudents');
      return sortByRollTail(data as any[]);
    },
    enabled: !!selectedBatchId,
  });

  // Fetch results for selected semester
  const { data: results = [] } = useQuery({
    queryKey: ['semester_results', selectedSemester],
    queryFn: async () => {
      if (!selectedSemester) return [];
      const { data, error } = await supabase.from('semester_results').select('*').eq('semester_id', selectedSemester);
      if (error) throw error;
      return data as SemesterResult[];
    },
    enabled: !!selectedSemester,
  });

  // Fetch ALL subjects across all semesters of this batch
  const { data: allSubjects = [] } = useQuery({
    queryKey: ['all_semester_subjects', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data: batchSemesters } = await supabase.from('semesters').select('id').eq('batch_id', selectedBatchId);
      const semIds = (batchSemesters || []).map(s => s.id);
      if (semIds.length === 0) return [];
      const { data, error } = await supabase.from('semester_subjects').select('*').in('semester_id', semIds);
      if (error) throw error;
      return data as Subject[];
    },
    enabled: !!selectedBatchId,
  });

  // Fetch ALL results across all semesters for Track Results
  const { data: allBatchResults = [] } = useQuery({
    queryKey: ['all_batch_results', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data: batchSemesters } = await supabase.from('semesters').select('id').eq('batch_id', selectedBatchId);
      const semIds = (batchSemesters || []).map(s => s.id);
      if (semIds.length === 0) return [];
      const { data, error } = await supabase.from('semester_results').select('*').in('semester_id', semIds);
      if (error) throw error;
      return data as SemesterResult[];
    },
    enabled: !!selectedBatchId,
  });

  // Add semester
  const addSemester = useMutation({
    mutationFn: async (semNum: number) => {
      const { error } = await supabase.from('semesters').insert({ batch_id: selectedBatchId, semester_number: semNum });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semesters', selectedBatchId] });
      setAddSemesterOpen(false);
      setNewSemNumber("");
      toast({ title: "Semester added successfully" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  // Save subject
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
      queryClient.invalidateQueries({ queryKey: ['all_semester_subjects', selectedBatchId] });
      setAddSubjectOpen(false);
      setEditingSubject(null);
      resetSubjectForm();
      toast({ title: editingSubject ? "Subject updated" : "Subject added" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  // Delete subject
  const deleteSubject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('semester_subjects').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_subjects', selectedSemester] });
      queryClient.invalidateQueries({ queryKey: ['all_semester_subjects', selectedBatchId] });
      toast({ title: "Subject deleted" });
    },
  });

  // Save all marks for a subject
  const saveAllMarks = useMutation({
    mutationFn: async () => {
      const subject = subjects.find(s => s.id === selectedSubjectId);
      if (!subject) return;
      
      for (const student of students) {
        const key = `${student.id}-${selectedSubjectId}`;
        const entry = marksEntry[key];
        if (!entry) continue;
        
        const internal = parseFloat(entry.internal) || 0;
        const external = parseFloat(entry.external) || 0;
        const total = internal + external;
        const existing = results.find(r => r.student_id === student.id && r.subject_id === selectedSubjectId && !r.is_arrear);
        
        const payload = {
          student_id: student.id,
          subject_id: selectedSubjectId,
          semester_id: selectedSemester,
          internal_marks: internal,
          external_marks: external,
          total_marks: total,
          status: entry.status,
          is_arrear: false,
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
      queryClient.invalidateQueries({ queryKey: ['all_batch_results', selectedBatchId] });
      toast({ title: "All marks saved!", description: "Results updated successfully" });
    },
    onError: (err: any) => toast({ title: "Error saving marks", description: err.message, variant: "destructive" }),
  });

  // Save arrear marks
  const saveArrearMarks = useMutation({
    mutationFn: async ({ resultId, internal, external, status }: { resultId: string; internal: number; external: number; status: string }) => {
      const total = internal + external;
      const { error } = await supabase.from('semester_results').update({
        internal_marks: internal,
        external_marks: external,
        total_marks: total,
        status,
      }).eq('id', resultId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_results', selectedSemester] });
      queryClient.invalidateQueries({ queryKey: ['all_batch_results', selectedBatchId] });
      toast({ title: "Arrear marks updated" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  // Propagate arrears
  const propagateArrears = useMutation({
    mutationFn: async () => {
      const currentSem = semesters.find(s => s.id === selectedSemester);
      if (!currentSem) return;
      const nextSem = semesters.find(s => s.semester_number === currentSem.semester_number + 1);
      if (!nextSem) throw new Error("No next semester found. Create the next semester first.");
      
      const failedResults = results.filter(r => r.status !== 'pass');
      for (const fr of failedResults) {
        const { data: existing } = await supabase
          .from('semester_results').select('id')
          .eq('student_id', fr.student_id).eq('subject_id', fr.subject_id)
          .eq('semester_id', nextSem.id).eq('is_arrear', true).maybeSingle();
        if (!existing) {
          await supabase.from('semester_results').insert({
            student_id: fr.student_id, subject_id: fr.subject_id,
            semester_id: nextSem.id, internal_marks: 0, external_marks: 0,
            total_marks: 0, status: fr.status, is_arrear: true,
            arrear_from_semester_id: fr.arrear_from_semester_id || selectedSemester,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['semester_results'] });
      queryClient.invalidateQueries({ queryKey: ['all_batch_results', selectedBatchId] });
      toast({ title: "Arrears carried forward to next semester" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const resetSubjectForm = () => {
    setSubjectForm({ subject_name: "", subject_code: "", internal_marks_max: 40, external_marks_max: 60, total_marks_max: 100, internal_passing: 20, external_passing: 30 });
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectForm({
      subject_name: subject.subject_name, subject_code: subject.subject_code,
      internal_marks_max: subject.internal_marks_max, external_marks_max: subject.external_marks_max,
      total_marks_max: subject.total_marks_max, internal_passing: subject.internal_passing,
      external_passing: subject.external_passing,
    });
    setAddSubjectOpen(true);
  };

  // Initialize marks entry when subject selected
  useEffect(() => {
    if (selectedSubjectId && students.length > 0) {
      const newEntries: Record<string, { internal: string; external: string; status: string }> = {};
      students.forEach(student => {
        const key = `${student.id}-${selectedSubjectId}`;
        const existing = results.find(r => r.student_id === student.id && r.subject_id === selectedSubjectId && !r.is_arrear);
        newEntries[key] = {
          internal: existing?.internal_marks?.toString() || '',
          external: existing?.external_marks?.toString() || '',
          status: existing?.status || 'pass',
        };
      });
      setMarksEntry(prev => ({ ...prev, ...newEntries }));
    }
  }, [selectedSubjectId, students, results]);

  // Initialize arrear marks entries
  useEffect(() => {
    if (viewMode === 'arrears' && arrearResults.length > 0) {
      const newEntries: Record<string, { internal: string; external: string; status: string }> = {};
      arrearResults.forEach(ar => {
        const arrKey = `arrear-${ar.id}`;
        if (!marksEntry[arrKey]) {
          newEntries[arrKey] = {
            internal: ar.internal_marks?.toString() || '0',
            external: ar.external_marks?.toString() || '0',
            status: ar.status,
          };
        }
      });
      if (Object.keys(newEntries).length > 0) {
        setMarksEntry(prev => ({ ...prev, ...newEntries }));
      }
    }
  }, [viewMode, results]);

  const arrearResults = results.filter(r => r.is_arrear || r.status !== 'pass');
  const arrearStudentIds = [...new Set(arrearResults.map(r => r.student_id))];
  const arrearStudents = students.filter(s => arrearStudentIds.includes(s.id));

  const filteredStudents = students.filter(s =>
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStudent = students.find(s => s.id === selectedStudentId);
  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);
  const currentSem = semesters.find(s => s.id === selectedSemester);

  // Get student results for Track Results dialog — manual join using allBatchResults + allSubjects
  const studentTrackResults = useMemo(() => {
    if (!selectedStudentId) return [];
    return allBatchResults.filter(r => r.student_id === selectedStudentId);
  }, [selectedStudentId, allBatchResults]);

  const getSubjectInfo = (subjectId: string) => allSubjects.find(s => s.id === subjectId);

  const statusBadge = (status: string, size: 'sm' | 'lg' = 'sm') => {
    const base = size === 'lg' ? 'px-4 py-1.5 text-sm font-bold' : 'px-2.5 py-0.5 text-xs font-bold';
    if (status === 'pass') return (
      <span className={cn(base, "inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/10")}>
        <CheckCircle2 className={size === 'lg' ? "h-4 w-4" : "h-3 w-3"} /> PASS
      </span>
    );
    if (status === 'fail_ra') return (
      <span className={cn(base, "inline-flex items-center gap-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 shadow-sm shadow-red-500/10")}>
        <XCircle className={size === 'lg' ? "h-4 w-4" : "h-3 w-3"} /> RA
      </span>
    );
    return (
      <span className={cn(base, "inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-sm shadow-amber-500/10")}>
        <MinusCircle className={size === 'lg' ? "h-4 w-4" : "h-3 w-3"} /> AAA
      </span>
    );
  };

  const StatusSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <div className="flex gap-1.5">
      {[
        { val: 'pass', label: 'PASS', icon: CheckCircle2, activeClass: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50 shadow-emerald-500/20 shadow-md', ringClass: 'ring-emerald-500/50' },
        { val: 'fail_ra', label: 'RA', icon: XCircle, activeClass: 'bg-red-500/25 text-red-300 border-red-400/50 shadow-red-500/20 shadow-md', ringClass: 'ring-red-500/50' },
        { val: 'absent_aaa', label: 'AAA', icon: MinusCircle, activeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/50 shadow-amber-500/20 shadow-md', ringClass: 'ring-amber-500/50' },
      ].map(opt => (
        <button
          key={opt.val}
          type="button"
          onClick={() => onChange(opt.val)}
          className={cn(
            "px-3 py-2 rounded-xl text-xs font-bold border transition-all duration-200 flex items-center gap-1.5",
            value === opt.val ? cn(opt.activeClass, "ring-2 ring-offset-1 ring-offset-background", opt.ringClass) : "bg-muted/20 text-muted-foreground border-border/30 hover:bg-muted/40"
          )}
        >
          <opt.icon className="h-3.5 w-3.5" />
          {opt.label}
        </button>
      ))}
    </div>
  );

  // Breadcrumb navigation
  const navigateTo = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'batches') { setSelectedBatchId(''); setSelectedSemester(''); setSelectedSubjectId(''); }
    if (mode === 'semesters') { setSelectedSemester(''); setSelectedSubjectId(''); }
    if (mode === 'subjects') { setSelectedSubjectId(''); }
  };

  const Breadcrumbs = () => {
    const crumbs: { label: string; mode: ViewMode }[] = [{ label: 'Batches', mode: 'batches' }];
    if (selectedBatchId && viewMode !== 'batches') crumbs.push({ label: `Semesters`, mode: 'semesters' });
    if (selectedSemester && !['batches', 'semesters'].includes(viewMode)) crumbs.push({ label: `Sem ${currentSem?.semester_number}`, mode: 'subjects' });
    if (selectedSubjectId && viewMode === 'marks') crumbs.push({ label: selectedSubject?.subject_code || 'Marks', mode: 'marks' });
    if (viewMode === 'track') crumbs.push({ label: 'Track Results', mode: 'track' });
    if (viewMode === 'arrears') crumbs.push({ label: 'Arrears', mode: 'arrears' });

    return (
      <div className="flex items-center gap-1.5 text-sm flex-wrap">
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb.mode}>
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />}
            <button
              onClick={() => navigateTo(crumb.mode)} data-readonly-safe="true"
              className={cn(
                "px-3 py-1.5 rounded-xl transition-all duration-200",
                i === crumbs.length - 1 ? "bg-primary/15 text-primary font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              {crumb.label}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="relative px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20 shadow-lg shadow-violet-500/10">
              <BarChart3 className="h-8 w-8 text-violet-400" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Results</h1>
              <p className="text-muted-foreground text-sm">Semester-wise examination results & arrear tracking</p>
            </div>
          </div>
          {viewMode !== 'batches' && <Breadcrumbs />}
        </motion.div>

        {/* BATCH SELECTION */}
        {viewMode === 'batches' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <BatchSelector onSelectBatch={(id) => { setSelectedBatchId(id); setViewMode('semesters'); }} title="Select Batch" description="Choose a batch to manage results" />
          </motion.div>
        )}

        {/* SEMESTERS GRID */}
        {viewMode === 'semesters' && selectedBatchId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground">Semesters</h2>
              <Button onClick={() => setAddSemesterOpen(true)}
                className="bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25 hover:shadow-xl rounded-xl">
                <Plus className="h-4 w-4 mr-2" /> Add Semester
              </Button>
            </div>

            {semesters.length === 0 ? (
              <div className="text-center py-20 glass-card-premium rounded-2xl border border-border/30">
                <Hash className="h-16 w-16 mx-auto text-muted-foreground/20 mb-4" />
                <p className="text-muted-foreground text-lg font-medium">No semesters yet</p>
                <p className="text-muted-foreground/60 text-sm mt-1">Add your first semester to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {semesters.map((sem, i) => (
                  <motion.div
                    key={sem.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    whileHover={{ y: -8, scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => { setSelectedSemester(sem.id); setViewMode('subjects'); }} data-readonly-safe="true"
                    className="cursor-pointer group"
                  >
                    <div className="relative overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-br from-card via-card to-violet-500/5 p-6 transition-all duration-300 group-hover:border-violet-500/50 group-hover:shadow-2xl group-hover:shadow-violet-500/15">
                      <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-violet-500/10 to-transparent rounded-bl-full" />
                      <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-purple-600/5 rounded-full blur-xl" />
                      <div className="relative">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/25 to-purple-600/25 flex items-center justify-center mb-4 group-hover:from-violet-500/35 group-hover:to-purple-600/35 transition-all shadow-inner">
                          <span className="text-3xl font-black text-violet-400">{sem.semester_number}</span>
                        </div>
                        <h3 className="text-lg font-bold text-foreground">Semester {sem.semester_number}</h3>
                        <p className="text-sm text-muted-foreground mt-1">Tap to manage</p>
                      </div>
                      <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/20 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* SUBJECTS GRID + ACTIONS */}
        {viewMode === 'subjects' && selectedSemester && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-foreground">Semester {currentSem?.semester_number} — Subjects</h2>
              <div className="flex items-center gap-2 flex-wrap">
                <Button onClick={() => { setViewMode('track'); }} variant="outline" className="rounded-xl border-violet-500/30 text-violet-400 hover:bg-violet-500/10 hover:border-violet-500/50 transition-all">
                  <Award className="h-4 w-4 mr-2" /> Track Results
                </Button>
                <Button onClick={() => { setViewMode('arrears'); }} variant="outline" className="rounded-xl border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/50 transition-all">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Arrears
                  {arrearResults.length > 0 && <span className="ml-1.5 px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-xs font-bold">{arrearResults.length}</span>}
                </Button>
                <Button onClick={() => { resetSubjectForm(); setEditingSubject(null); setAddSubjectOpen(true); }}
                  className="bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25 rounded-xl">
                  <Plus className="h-4 w-4 mr-2" /> Add Subject
                </Button>
              </div>
            </div>

            {subjects.length === 0 ? (
              <div className="text-center py-20 glass-card-premium rounded-2xl border border-border/30">
                <BookOpen className="h-16 w-16 mx-auto text-muted-foreground/20 mb-4" />
                <p className="text-muted-foreground text-lg font-medium">No subjects added yet</p>
                <p className="text-muted-foreground/60 text-sm mt-1">Add subjects to start entering marks</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {subjects.map((sub, i) => {
                  const subResults = results.filter(r => r.subject_id === sub.id && !r.is_arrear);
                  const passed = subResults.filter(r => r.status === 'pass').length;
                  const total = subResults.length;

                  return (
                    <motion.div
                      key={sub.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      whileHover={{ y: -6 }}
                      className="group"
                    >
                      <div className="relative overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 transition-all duration-300 group-hover:border-violet-500/40 group-hover:shadow-xl group-hover:shadow-violet-500/10">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-violet-500/5 to-transparent rounded-bl-full" />
                        
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1 min-w-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/15 text-violet-400 text-xs font-bold font-mono mb-2">
                              <Hash className="h-3 w-3" />{sub.subject_code}
                            </div>
                            <h3 className="text-base font-bold text-foreground truncate">{sub.subject_name}</h3>
                          </div>
                          <div className="flex items-center gap-1 ml-2 shrink-0">
                            <button onClick={(e) => { e.stopPropagation(); openEditSubject(sub); }}
                              className="p-2 rounded-xl hover:bg-violet-500/10 text-muted-foreground hover:text-violet-400 transition-all">
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); deleteSubject.mutate(sub.id); }}
                              className="p-2 rounded-xl hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-all">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center mb-4">
                          <div className="rounded-xl bg-muted/30 p-2.5 border border-border/20">
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Internal</p>
                            <p className="text-sm font-bold text-foreground">{sub.internal_marks_max}</p>
                            <p className="text-[10px] text-amber-400 font-medium">Pass: {sub.internal_passing}</p>
                          </div>
                          <div className="rounded-xl bg-muted/30 p-2.5 border border-border/20">
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">External</p>
                            <p className="text-sm font-bold text-foreground">{sub.external_marks_max}</p>
                            <p className="text-[10px] text-amber-400 font-medium">Pass: {sub.external_passing}</p>
                          </div>
                          <div className="rounded-xl bg-violet-500/10 p-2.5 border border-violet-500/20">
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Total</p>
                            <p className="text-sm font-bold text-violet-400">{sub.total_marks_max}</p>
                          </div>
                        </div>

                        {total > 0 && (
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex-1 h-2 bg-muted/50 rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full transition-all", passed === total ? "bg-emerald-500" : "bg-amber-500")} style={{ width: `${(passed / total) * 100}%` }} />
                            </div>
                            <span className="text-xs font-bold text-muted-foreground">{passed}/{total}</span>
                          </div>
                        )}

                        <Button
                          onClick={() => { setSelectedSubjectId(sub.id); setViewMode('marks'); }} data-readonly-safe="true"
                          className="w-full rounded-xl bg-gradient-to-r from-violet-500/15 to-purple-600/15 text-violet-400 border border-violet-500/20 hover:from-violet-500/25 hover:to-purple-600/25 transition-all h-11"
                          variant="ghost"
                        >
                          <FileText className="h-4 w-4 mr-2" /> Enter / View Marks
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* MARKS ENTRY VIEW — Per Subject */}
        {viewMode === 'marks' && selectedSubjectId && selectedSubject && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-violet-500/15 text-violet-400 text-sm font-mono font-bold">{selectedSubject.subject_code}</span>
                  {selectedSubject.subject_name}
                </h2>
                <p className="text-sm text-muted-foreground mt-1.5">
                  Internal: {selectedSubject.internal_marks_max} (Pass: {selectedSubject.internal_passing}) | 
                  External: {selectedSubject.external_marks_max} (Pass: {selectedSubject.external_passing}) | 
                  Total: {selectedSubject.total_marks_max}
                </p>
              </div>
              <Button
                onClick={() => saveAllMarks.mutate()}
                disabled={saveAllMarks.isPending}
                className="bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/25 rounded-xl px-6 h-11"
              >
                {saveAllMarks.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save All Marks
              </Button>
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search students..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card border-border/50 rounded-xl h-11" />
            </div>

            <div className="glass-card-premium rounded-2xl overflow-hidden border border-border/30">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-violet-500/5 hover:bg-violet-500/5 border-b border-border/30">
                      <TableHead className="font-bold text-xs uppercase tracking-wider w-[100px] text-violet-400">Roll No</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-violet-400">Student Name</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-center w-[120px] text-violet-400">Internal ({selectedSubject.internal_marks_max})</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-center w-[120px] text-violet-400">External ({selectedSubject.external_marks_max})</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-center w-[80px] text-violet-400">Total</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-center w-[220px] text-violet-400">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.map((student, idx) => {
                      const key = `${student.id}-${selectedSubjectId}`;
                      const entry = marksEntry[key] || { internal: '', external: '', status: 'pass' };
                      const total = (parseFloat(entry.internal) || 0) + (parseFloat(entry.external) || 0);

                      return (
                        <TableRow key={student.id} className={cn("transition-colors border-b border-border/10", idx % 2 === 0 ? "bg-card/50" : "bg-card/20")}>
                          <TableCell className="font-mono text-sm font-bold text-violet-400">{student.roll_number}</TableCell>
                          <TableCell className="font-medium text-foreground">{student.full_name}</TableCell>
                          <TableCell className="text-center p-2">
                            <Input
                              type="number"
                              inputMode="numeric"
                              value={entry.internal}
                              onChange={(e) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, internal: e.target.value } }))}
                              className="h-11 w-24 mx-auto text-center text-base font-semibold rounded-xl border-border/50 bg-muted/20 focus:bg-card focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30"
                              max={selectedSubject.internal_marks_max}
                              min={0}
                              style={{ fontSize: '16px' }}
                            />
                          </TableCell>
                          <TableCell className="text-center p-2">
                            <Input
                              type="number"
                              inputMode="numeric"
                              value={entry.external}
                              onChange={(e) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, external: e.target.value } }))}
                              className="h-11 w-24 mx-auto text-center text-base font-semibold rounded-xl border-border/50 bg-muted/20 focus:bg-card focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30"
                              max={selectedSubject.external_marks_max}
                              min={0}
                              style={{ fontSize: '16px' }}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={cn("text-base font-bold px-4 py-2 rounded-xl inline-block",
                              total > 0 ? "bg-violet-500/15 text-violet-400" : "text-muted-foreground/40"
                            )}>{total || '—'}</span>
                          </TableCell>
                          <TableCell className="text-center p-2">
                            <StatusSelect value={entry.status} onChange={(v) => setMarksEntry(prev => ({ ...prev, [key]: { ...entry, status: v } }))} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </motion.div>
        )}

        {/* TRACK RESULTS TAB */}
        {viewMode === 'track' && selectedSemester && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Award className="h-5 w-5 text-violet-400" />
                Track Results — Semester {currentSem?.semester_number}
              </h2>
            </div>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search students..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card border-border/50 rounded-xl h-11" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudents.map((student, i) => {
                const studentResults = results.filter(r => r.student_id === student.id && !r.is_arrear);
                const passed = studentResults.filter(r => r.status === 'pass').length;
                const total = studentResults.length;
                const allPass = total > 0 && passed === total;
                const hasArrears = results.some(r => r.student_id === student.id && (r.is_arrear || r.status !== 'pass'));

                return (
                  <motion.div
                    key={student.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    whileHover={{ y: -6 }}
                    className="cursor-pointer group"
                    onClick={() => { setSelectedStudentId(student.id); setStudentResultsOpen(true); }} data-readonly-safe="true"
                  >
                    <div className={cn(
                      "relative overflow-hidden rounded-2xl border p-5 transition-all duration-300 group-hover:shadow-xl",
                      allPass ? "border-emerald-500/30 bg-gradient-to-br from-card to-emerald-500/5 group-hover:shadow-emerald-500/10 group-hover:border-emerald-500/50" :
                      hasArrears ? "border-red-500/20 bg-gradient-to-br from-card to-red-500/5 group-hover:shadow-red-500/10 group-hover:border-red-500/40" :
                      total > 0 ? "border-amber-500/30 bg-gradient-to-br from-card to-amber-500/5 group-hover:shadow-amber-500/10" :
                      "border-border/40 bg-card group-hover:border-violet-500/40"
                    )}>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-bold text-foreground text-base">{student.full_name}</p>
                          <p className="text-sm text-muted-foreground font-mono">{student.roll_number}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {allPass && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                          {hasArrears && !allPass && <AlertTriangle className="h-5 w-5 text-red-400" />}
                          <ChevronRight className="h-5 w-5 text-muted-foreground/30 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
                        </div>
                      </div>
                      {total > 0 ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2.5 bg-muted/50 rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full transition-all", allPass ? "bg-emerald-500" : "bg-amber-500")} style={{ width: `${(passed / total) * 100}%` }} />
                            </div>
                            <span className="text-xs font-bold text-muted-foreground">{passed}/{total}</span>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {studentResults.map(r => {
                              const sub = subjects.find(s => s.id === r.subject_id);
                              return (
                                <span key={r.id} className={cn("text-[10px] px-2 py-1 rounded-lg font-mono font-bold",
                                  r.status === 'pass' ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" : r.status === 'fail_ra' ? "bg-red-500/15 text-red-400 border border-red-500/20" : "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                                )}>
                                  {sub?.subject_code}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground/50 italic">No results entered yet</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ARREARS TAB */}
        {viewMode === 'arrears' && selectedSemester && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-red-400" />
                Arrear Students ({arrearStudents.length})
              </h2>
              <Button onClick={() => propagateArrears.mutate()}
                disabled={propagateArrears.isPending || arrearResults.length === 0}
                className="bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/20 rounded-xl h-11">
                {propagateArrears.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ArrowRight className="h-4 w-4 mr-2" />}
                Carry Forward to Next Sem
              </Button>
            </div>

            {arrearResults.length === 0 ? (
              <div className="text-center py-20 glass-card-premium rounded-2xl border border-border/30">
                <CheckCircle2 className="h-16 w-16 mx-auto text-emerald-500/30 mb-4" />
                <p className="text-xl text-muted-foreground font-medium">No arrears! All students passed.</p>
                <p className="text-sm text-muted-foreground/60 mt-1">Great work! 🎉</p>
              </div>
            ) : (
              <div className="space-y-5">
                {arrearStudents.map(student => {
                  const studentArrears = arrearResults.filter(r => r.student_id === student.id);
                  return (
                    <motion.div 
                      key={student.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card-premium rounded-2xl border border-red-500/20 overflow-hidden"
                    >
                      <div className="px-5 py-4 bg-gradient-to-r from-red-500/10 to-orange-500/5 border-b border-red-500/15 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center border border-red-500/20">
                          <Users className="h-5 w-5 text-red-400" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-base">{student.full_name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{student.roll_number}</p>
                        </div>
                        <Badge className="ml-auto bg-red-500/15 text-red-400 border-red-500/30 text-sm px-3 py-1">{studentArrears.length} Arrear{studentArrears.length > 1 ? 's' : ''}</Badge>
                      </div>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-red-500/5 hover:bg-red-500/5 border-b border-border/20">
                              <TableHead className="font-bold text-xs uppercase text-red-400">Code</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-red-400">Subject</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-center w-[110px] text-red-400">Internal</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-center w-[110px] text-red-400">External</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-center w-[80px] text-red-400">Total</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-center w-[220px] text-red-400">Status</TableHead>
                              <TableHead className="font-bold text-xs uppercase text-center w-[80px] text-red-400">Save</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {studentArrears.map(ar => {
                              const sub = allSubjects.find(s => s.id === ar.subject_id) || subjects.find(s => s.id === ar.subject_id);
                              const arrKey = `arrear-${ar.id}`;
                              const arrEntry = marksEntry[arrKey] || {
                                internal: ar.internal_marks?.toString() || '0',
                                external: ar.external_marks?.toString() || '0',
                                status: ar.status,
                              };
                              const total = (parseFloat(arrEntry.internal) || 0) + (parseFloat(arrEntry.external) || 0);

                              return (
                                <TableRow key={ar.id} className="hover:bg-red-500/5 border-b border-border/10">
                                  <TableCell className="font-mono text-sm font-bold text-violet-400">{sub?.subject_code || '—'}</TableCell>
                                  <TableCell className="font-medium text-foreground text-sm">{sub?.subject_name || 'Unknown Subject'}</TableCell>
                                  <TableCell className="text-center p-2">
                                    <Input type="number" inputMode="numeric" value={arrEntry.internal}
                                      onChange={(e) => setMarksEntry(prev => ({ ...prev, [arrKey]: { ...arrEntry, internal: e.target.value } }))}
                                      className="h-11 w-24 mx-auto text-center text-base font-semibold rounded-xl border-border/50 bg-muted/20 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30"
                                      max={sub?.internal_marks_max} min={0} style={{ fontSize: '16px' }} />
                                  </TableCell>
                                  <TableCell className="text-center p-2">
                                    <Input type="number" inputMode="numeric" value={arrEntry.external}
                                      onChange={(e) => setMarksEntry(prev => ({ ...prev, [arrKey]: { ...arrEntry, external: e.target.value } }))}
                                      className="h-11 w-24 mx-auto text-center text-base font-semibold rounded-xl border-border/50 bg-muted/20 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30"
                                      max={sub?.external_marks_max} min={0} style={{ fontSize: '16px' }} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <span className="text-base font-bold px-4 py-2 rounded-xl bg-violet-500/15 text-violet-400 inline-block">{total || '—'}</span>
                                  </TableCell>
                                  <TableCell className="text-center p-2">
                                    <StatusSelect value={arrEntry.status} onChange={(v) => setMarksEntry(prev => ({ ...prev, [arrKey]: { ...arrEntry, status: v } }))} />
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <Button size="sm" onClick={() => {
                                      saveArrearMarks.mutate({
                                        resultId: ar.id,
                                        internal: parseFloat(arrEntry.internal) || 0,
                                        external: parseFloat(arrEntry.external) || 0,
                                        status: arrEntry.status,
                                      });
                                    }} disabled={saveArrearMarks.isPending}
                                      className="h-10 px-4 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all">
                                      <Save className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Add Semester Dialog */}
      <Dialog open={addSemesterOpen} onOpenChange={setAddSemesterOpen}>
        <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
          <DialogHeader>
            <DialogTitle className="gradient-text text-xl">Add Semester</DialogTitle>
            <DialogDescription>Create a new semester for this batch</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Semester Number</Label>
              <Input type="number" value={newSemNumber} onChange={(e) => setNewSemNumber(e.target.value)} placeholder="e.g. 1, 2, 3..." min={1} max={10}
                className="rounded-xl h-11" style={{ fontSize: '16px' }} />
            </div>
            <Button onClick={() => addSemester.mutate(parseInt(newSemNumber))} disabled={!newSemNumber || addSemester.isPending}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl h-11">
              {addSemester.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Semester"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Subject Dialog */}
      <Dialog open={addSubjectOpen} onOpenChange={(open) => { setAddSubjectOpen(open); if (!open) { setEditingSubject(null); resetSubjectForm(); } }}>
        <DialogContent className="sm:max-w-lg glass-card-premium border-border/50">
          <DialogHeader>
            <DialogTitle className="gradient-text text-xl">{editingSubject ? "Edit Subject" : "Add Subject"}</DialogTitle>
            <DialogDescription>Enter subject details and marking scheme</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Subject Name</Label>
                <Input value={subjectForm.subject_name} onChange={(e) => setSubjectForm(p => ({ ...p, subject_name: e.target.value }))} placeholder="e.g. Data Structures" className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Subject Code</Label>
                <Input value={subjectForm.subject_code} onChange={(e) => setSubjectForm(p => ({ ...p, subject_code: e.target.value }))} placeholder="e.g. CS201" className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Internal Max</Label>
                <Input type="number" value={subjectForm.internal_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, internal_marks_max: parseInt(e.target.value) || 0 }))} className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold">External Max</Label>
                <Input type="number" value={subjectForm.external_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, external_marks_max: parseInt(e.target.value) || 0 }))} className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Total Max</Label>
                <Input type="number" value={subjectForm.total_marks_max} onChange={(e) => setSubjectForm(p => ({ ...p, total_marks_max: parseInt(e.target.value) || 0 }))} className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Internal Passing</Label>
                <Input type="number" value={subjectForm.internal_passing} onChange={(e) => setSubjectForm(p => ({ ...p, internal_passing: parseInt(e.target.value) || 0 }))} className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold">External Passing</Label>
                <Input type="number" value={subjectForm.external_passing} onChange={(e) => setSubjectForm(p => ({ ...p, external_passing: parseInt(e.target.value) || 0 }))} className="rounded-xl h-11" style={{ fontSize: '16px' }} />
              </div>
            </div>
            <Button onClick={() => saveSubject.mutate()} disabled={!subjectForm.subject_name || !subjectForm.subject_code || saveSubject.isPending}
              className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl h-11 text-base">
              {saveSubject.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : editingSubject ? "Update Subject" : "Add Subject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Student Results Dialog — University Style */}
      <Dialog open={studentResultsOpen} onOpenChange={(open) => { setStudentResultsOpen(open); if (!open) setSelectedStudentId(""); }}>
        <DialogContent className="sm:max-w-3xl glass-card-premium border-border/50 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="text-center space-y-3 pb-4 border-b border-border/30">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/10 text-violet-400 text-sm font-semibold border border-violet-500/20">
                <Award className="h-4 w-4" /> Examination Results
              </div>
              <DialogTitle className="text-2xl font-bold gradient-text">{selectedStudent?.full_name}</DialogTitle>
              <DialogDescription className="font-mono text-base">Roll Number: {selectedStudent?.roll_number}</DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-6 pt-4">
            {semesters.map(sem => {
              const semResults = studentTrackResults.filter(r => r.semester_id === sem.id && !r.is_arrear);
              const arrResults = studentTrackResults.filter(r => r.semester_id === sem.id && r.is_arrear);
              if (semResults.length === 0 && arrResults.length === 0) return null;

              const allPassed = semResults.length > 0 && semResults.every(r => r.status === 'pass');

              return (
                <div key={sem.id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-bold text-foreground flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-400 font-bold text-sm border border-violet-500/20">
                        {sem.semester_number}
                      </div>
                      Semester {sem.semester_number}
                    </h4>
                    {allPassed && <span className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/20">ALL CLEAR ✓</span>}
                  </div>

                  <div className="rounded-xl overflow-hidden border border-border/30">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-violet-500/5 hover:bg-violet-500/5">
                          <TableHead className="font-bold text-xs text-violet-400">Code</TableHead>
                          <TableHead className="font-bold text-xs text-violet-400">Subject</TableHead>
                          <TableHead className="font-bold text-xs text-center text-violet-400">Internal</TableHead>
                          <TableHead className="font-bold text-xs text-center text-violet-400">External</TableHead>
                          <TableHead className="font-bold text-xs text-center text-violet-400">Total</TableHead>
                          <TableHead className="font-bold text-xs text-center text-violet-400">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {semResults.map((r) => {
                          const sub = getSubjectInfo(r.subject_id);
                          return (
                            <TableRow key={r.id} className="border-b border-border/10">
                              <TableCell className="font-mono text-violet-400 font-bold text-sm">{sub?.subject_code || '—'}</TableCell>
                              <TableCell className="font-medium text-sm">{sub?.subject_name || '—'}</TableCell>
                              <TableCell className="text-center text-sm font-medium">{r.internal_marks}</TableCell>
                              <TableCell className="text-center text-sm font-medium">{r.external_marks}</TableCell>
                              <TableCell className="text-center font-bold text-sm">{r.total_marks}</TableCell>
                              <TableCell className="text-center">{statusBadge(r.status)}</TableCell>
                            </TableRow>
                          );
                        })}
                        {arrResults.length > 0 && (
                          <>
                            <TableRow>
                              <TableCell colSpan={6} className="bg-red-500/5 text-red-400 font-semibold text-sm py-2.5 border-y border-red-500/10">
                                <AlertTriangle className="h-3.5 w-3.5 inline mr-2" /> Arrear Papers
                              </TableCell>
                            </TableRow>
                            {arrResults.map((r) => {
                              const sub = getSubjectInfo(r.subject_id);
                              return (
                                <TableRow key={r.id} className="bg-red-500/5 border-b border-border/10">
                                  <TableCell className="font-mono text-red-400 font-bold text-sm">{sub?.subject_code || '—'}</TableCell>
                                  <TableCell className="font-medium text-sm">{sub?.subject_name || '—'}</TableCell>
                                  <TableCell className="text-center text-sm font-medium">{r.internal_marks}</TableCell>
                                  <TableCell className="text-center text-sm font-medium">{r.external_marks}</TableCell>
                                  <TableCell className="text-center font-bold text-sm">{r.total_marks}</TableCell>
                                  <TableCell className="text-center">{statusBadge(r.status)}</TableCell>
                                </TableRow>
                              );
                            })}
                          </>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })}
            {studentTrackResults.length === 0 && (
              <div className="text-center py-12">
                <GraduationCap className="h-14 w-14 mx-auto text-muted-foreground/20 mb-3" />
                <p className="text-muted-foreground text-lg">No results found for this student</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Results;
