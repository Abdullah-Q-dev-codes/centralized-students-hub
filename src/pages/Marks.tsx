import { useState, useEffect } from "react";
import { 
  Plus, Save, ArrowLeft, Trash2, BookOpen, ClipboardList, 
  BarChart3, TrendingUp, CheckCircle, Loader2, Sparkles,
  Code, Hash, GripVertical, X
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BatchSelector } from "@/components/BatchSelector";
import { Badge } from "@/components/ui/badge";
import { useActivityLog } from "@/hooks/useActivityLog";

interface MarkSubject {
  id: string;
  batch_id: string;
  subject_name: string;
  subject_code: string;
  columns: string[];
  column_totals: Record<string, number>;
  created_at: string;
}

interface StudentWithMarks {
  id: string;
  full_name: string;
  roll_number: string;
  marks: Record<string, number>;
}

type ViewMode = 'batches' | 'subjects' | 'marks';
type PassStatus = 'auto' | 'pass' | 'fail';

const Marks = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { logActivity } = useActivityLog();

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<MarkSubject | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('batches');

  // Add subject dialog
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");
  const [newColumns, setNewColumns] = useState<{ name: string; total: number }[]>([
    { name: "Assignment 1", total: 25 },
    { name: "Test 1", total: 50 },
  ]);
  const [newColumnInput, setNewColumnInput] = useState("");
  const [newColumnTotalInput, setNewColumnTotalInput] = useState("100");

  // Delete subject
  const [deleteSubjectId, setDeleteSubjectId] = useState<string | null>(null);

  // Marks
  const [marksData, setMarksData] = useState<Record<string, Record<string, number>>>({});
  const [passStatus, setPassStatus] = useState<Record<string, PassStatus>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Fetch subjects for batch
  const { data: subjects, isLoading: subjectsLoading, refetch: refetchSubjects } = useQuery({
    queryKey: ['mark-subjects', selectedBatchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mark_subjects')
        .select('*')
        .eq('batch_id', selectedBatchId!)
        .order('created_at');
      if (error) throw error;
      return (data || []).map((s: any) => {
        const cols: string[] = Array.isArray(s.columns) ? s.columns : JSON.parse(s.columns || '[]');
        let totals: Record<string, number> = {};
        try {
          totals = typeof s.column_totals === 'string' ? JSON.parse(s.column_totals) : (s.column_totals || {});
        } catch { totals = {}; }
        // backfill defaults
        cols.forEach(c => { if (totals[c] == null) totals[c] = 100; });
        return { ...s, columns: cols, column_totals: totals } as MarkSubject;
      });
    },
    enabled: !!selectedBatchId,
  });

  // Fetch students for batch
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['students-marks', selectedBatchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('id, full_name, roll_number')
        .eq('batch_id', selectedBatchId!)
        .eq('status', 'active')
        .order('full_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedBatchId,
  });

  // Fetch existing marks for selected subject
  const { data: existingMarks, refetch: refetchMarks } = useQuery({
    queryKey: ['custom-marks', selectedSubject?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_marks')
        .select('*')
        .eq('subject_id', selectedSubject!.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedSubject?.id,
  });

  // Fetch manual pass/fail overrides for selected subject
  const { data: existingPassStatus, refetch: refetchPassStatus } = useQuery({
    queryKey: ['subject-pass-status', selectedSubject?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('subject_pass_status')
        .select('*')
        .eq('subject_id', selectedSubject!.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedSubject?.id,
  });

  // Initialize marks data when existing marks load
  useEffect(() => {
    if (existingMarks && students && selectedSubject) {
      const data: Record<string, Record<string, number>> = {};
      students.forEach(s => {
        data[s.id] = {};
        selectedSubject.columns.forEach(col => {
          const existing = existingMarks.find(
            (m: any) => m.student_id === s.id && m.column_name === col
          );
          data[s.id][col] = existing ? Number(existing.marks) : 0;
        });
      });
      setMarksData(data);
      setIsSaved(false);
    }
  }, [existingMarks, students, selectedSubject]);

  // Initialize pass status overrides
  useEffect(() => {
    if (existingPassStatus && students) {
      const map: Record<string, PassStatus> = {};
      students.forEach(s => {
        const existing = existingPassStatus.find((p: any) => p.student_id === s.id);
        map[s.id] = (existing?.status as PassStatus) || 'auto';
      });
      setPassStatus(map);
    }
  }, [existingPassStatus, students]);

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setViewMode('subjects');
  };

  const handleAddColumn = () => {
    const col = newColumnInput.trim();
    const totalNum = Number(newColumnTotalInput) || 0;
    if (!col) return;
    if (totalNum <= 0) {
      toast({ title: "Invalid Total", description: "Total marks must be greater than 0", variant: "destructive" });
      return;
    }
    if (newColumns.some(c => c.name === col)) {
      toast({ title: "Duplicate", description: "Column already exists", variant: "destructive" });
      return;
    }
    setNewColumns([...newColumns, { name: col, total: totalNum }]);
    setNewColumnInput("");
    setNewColumnTotalInput("100");
  };

  const handleRemoveColumn = (idx: number) => {
    setNewColumns(newColumns.filter((_, i) => i !== idx));
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim() || !newSubjectCode.trim()) {
      toast({ title: "Error", description: "Subject name and code are required", variant: "destructive" });
      return;
    }
    if (newColumns.length === 0) {
      toast({ title: "Error", description: "Add at least one column", variant: "destructive" });
      return;
    }

    try {
      const colsArr = newColumns.map(c => c.name);
      const colTotals: Record<string, number> = {};
      newColumns.forEach(c => { colTotals[c.name] = c.total; });

      const { error } = await (supabase as any).from('mark_subjects').insert({
        batch_id: selectedBatchId,
        subject_name: newSubjectName.trim(),
        subject_code: newSubjectCode.trim(),
        columns: colsArr,
        column_totals: colTotals,
      });
      if (error) throw error;

      toast({ title: "Subject Added", description: `${newSubjectName} created successfully` });
      logActivity('add_subject', 'Marks', `Added subject: ${newSubjectName} (${newSubjectCode})`);
      setIsAddSubjectOpen(false);
      setNewSubjectName("");
      setNewSubjectCode("");
      setNewColumns([{ name: "Assignment 1", total: 25 }, { name: "Test 1", total: 50 }]);
      refetchSubjects();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDeleteSubject = async () => {
    if (!deleteSubjectId) return;
    try {
      await supabase.from('custom_marks').delete().eq('subject_id', deleteSubjectId);
      const { error } = await supabase.from('mark_subjects').delete().eq('id', deleteSubjectId);
      if (error) throw error;
      toast({ title: "Deleted", description: "Subject and all marks removed" });
      logActivity('delete_subject', 'Marks', `Deleted a subject`);
      setDeleteSubjectId(null);
      refetchSubjects();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleMarkChange = (studentId: string, columnName: string, value: string) => {
    const numValue = value === '' ? 0 : Number(value);
    setMarksData(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [columnName]: numValue },
    }));
    setIsSaved(false);
  };

  const handleSaveAllMarks = async () => {
    if (!selectedSubject) return;
    setIsSaving(true);

    try {
      const upserts: any[] = [];
      Object.entries(marksData).forEach(([studentId, cols]) => {
        Object.entries(cols).forEach(([colName, marks]) => {
          upserts.push({
            subject_id: selectedSubject.id,
            student_id: studentId,
            column_name: colName,
            marks,
          });
        });
      });

      const { error } = await supabase
        .from('custom_marks')
        .upsert(upserts, { onConflict: 'subject_id,student_id,column_name' });

      if (error) throw error;

      // Save manual pass/fail overrides
      const passUpserts = Object.entries(passStatus).map(([studentId, status]) => ({
        subject_id: selectedSubject.id,
        student_id: studentId,
        status,
      }));
      if (passUpserts.length > 0) {
        const { error: psErr } = await (supabase as any)
          .from('subject_pass_status')
          .upsert(passUpserts, { onConflict: 'subject_id,student_id' });
        if (psErr) throw psErr;
      }

      setIsSaved(true);
      logActivity('save_marks', 'Marks', `Saved marks for ${selectedSubject.subject_name}`);
      toast({ title: "✓ All Marks Saved", description: `Marks for ${selectedSubject.subject_name} saved successfully` });
      
      setTimeout(() => setIsSaved(false), 3000);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const getTotal = (studentId: string) => {
    const cols = marksData[studentId] || {};
    return Object.values(cols).reduce((sum, v) => sum + v, 0);
  };

  const getMaxTotal = () => {
    if (!selectedSubject) return 0;
    return selectedSubject.columns.reduce((sum, c) => sum + (selectedSubject.column_totals[c] || 0), 0);
  };

  const getResultStatus = (studentId: string): 'PASS' | 'FAIL' | 'N/A' => {
    const override = passStatus[studentId];
    if (override === 'pass') return 'PASS';
    if (override === 'fail') return 'FAIL';
    const total = getTotal(studentId);
    const max = getMaxTotal();
    if (max === 0) return 'N/A';
    const pct = (total / max) * 100;
    if (pct >= 50) return 'PASS';
    return 'FAIL';
  };

  const cyclePassStatus = (studentId: string) => {
    setPassStatus(prev => {
      const cur = prev[studentId] || 'auto';
      const next: PassStatus = cur === 'auto' ? 'pass' : cur === 'pass' ? 'fail' : 'auto';
      return { ...prev, [studentId]: next };
    });
    setIsSaved(false);
  };

  // Breadcrumbs
  const renderBreadcrumbs = () => (
    <div className="flex items-center gap-2 text-sm flex-wrap">
      <button onClick={() => { setViewMode('batches'); setSelectedBatchId(null); setSelectedSubject(null); }}
        className="text-primary hover:underline font-medium">Marks</button>
      {viewMode !== 'batches' && (
        <>
          <span className="text-muted-foreground">/</span>
          <button onClick={() => { setViewMode('subjects'); setSelectedSubject(null); }}
            className={`font-medium ${viewMode === 'subjects' ? 'text-foreground' : 'text-primary hover:underline'}`}>
            {selectedBatchName}
          </button>
        </>
      )}
      {viewMode === 'marks' && selectedSubject && (
        <>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">{selectedSubject.subject_name}</span>
        </>
      )}
    </div>
  );

  // BATCH SELECTION
  if (viewMode === 'batches') {
    return (
      <div className="min-h-screen bg-background">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
        </div>
        <div className="relative container px-4 py-8 max-w-6xl mx-auto space-y-8">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-primary to-primary/60 shadow-lg shadow-primary/25">
                <ClipboardList className="h-7 w-7 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Student Marks</h1>
                <p className="text-muted-foreground">Select a batch to manage marks</p>
              </div>
              <Sparkles className="h-5 w-5 text-accent animate-pulse ml-1" />
            </div>
          </motion.div>
          <BatchSelector
            onSelectBatch={handleSelectBatch}
            title="Select Batch"
            description="Choose a batch to view and manage student marks"
          />
        </div>
      </div>
    );
  }

  // SUBJECTS GRID
  if (viewMode === 'subjects') {
    return (
      <div className="min-h-screen bg-background">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        </div>
        <div className="relative container px-4 py-8 max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            {renderBreadcrumbs()}
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => { setViewMode('batches'); setSelectedBatchId(null); }}>
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Subjects — {selectedBatchName}</h1>
                  <p className="text-muted-foreground">Select a subject to enter marks</p>
                </div>
              </div>
              <Button onClick={() => setIsAddSubjectOpen(true)}
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25 gap-2">
                <Plus className="h-4 w-4" />
                Add Subject
              </Button>
            </div>
          </motion.div>

          {/* Subjects Grid */}
          {subjectsLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !subjects || subjects.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card-premium rounded-2xl p-12 text-center">
              <BookOpen className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-xl font-semibold text-foreground mb-2">No Subjects Yet</p>
              <p className="text-muted-foreground mb-6">Add your first subject with custom mark columns</p>
              <Button onClick={() => setIsAddSubjectOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" /> Add Subject
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {subjects.map((subject, idx) => (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group"
                >
                  <div className="glass-card-premium rounded-2xl p-6 hover:border-primary/30 transition-all duration-300 cursor-pointer hover-lift relative overflow-hidden"
                    onClick={() => { setSelectedSubject(subject); setViewMode('marks'); }}>
                    {/* Glow */}
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="relative">
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10">
                          <BookOpen className="h-6 w-6 text-primary" />
                        </div>
                        <Button variant="ghost" size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 h-8 w-8"
                          onClick={(e) => { e.stopPropagation(); setDeleteSubjectId(subject.id); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <h3 className="text-lg font-bold text-foreground mb-1">{subject.subject_name}</h3>
                      <div className="flex items-center gap-2 mb-4">
                        <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                          <Code className="h-3 w-3 mr-1" />
                          {subject.subject_code}
                        </Badge>
                        <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                          <Hash className="h-3 w-3 mr-1" />
                          {subject.columns.length} columns
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {subject.columns.slice(0, 4).map((col, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-secondary/80 text-xs text-muted-foreground">
                            {col}
                          </span>
                        ))}
                        {subject.columns.length > 4 && (
                          <span className="px-2 py-0.5 rounded-md bg-secondary/80 text-xs text-muted-foreground">
                            +{subject.columns.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Add Subject Dialog */}
          <Dialog open={isAddSubjectOpen} onOpenChange={setIsAddSubjectOpen}>
            <DialogContent className="glass-card-premium border-border/50 max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-foreground flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  Add New Subject
                </DialogTitle>
                <DialogDescription>Configure subject details and mark columns</DialogDescription>
              </DialogHeader>

              <div className="space-y-5 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">Subject Name</Label>
                    <Input value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)}
                      placeholder="e.g., Mathematics" className="bg-secondary/50 border-border/50"
                      style={{ fontSize: '16px' }} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground">Subject Code</Label>
                    <Input value={newSubjectCode} onChange={e => setNewSubjectCode(e.target.value)}
                      placeholder="e.g., MAT101" className="bg-secondary/50 border-border/50"
                      style={{ fontSize: '16px' }} />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-foreground">Mark Columns (with Total Marks)</Label>
                  <p className="text-xs text-muted-foreground">Add columns like Assignment 1, Test 1 with their max marks (e.g. 25, 50, 100)</p>
                  
                  <div className="grid grid-cols-[1fr_100px_auto] gap-2">
                    <Input value={newColumnInput} onChange={e => setNewColumnInput(e.target.value)}
                      placeholder="Column name..." className="bg-secondary/50 border-border/50"
                      style={{ fontSize: '16px' }}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddColumn())} />
                    <Input value={newColumnTotalInput} onChange={e => setNewColumnTotalInput(e.target.value)}
                      type="number" inputMode="numeric" placeholder="Total"
                      className="bg-secondary/50 border-border/50 text-center"
                      style={{ fontSize: '16px' }} />
                    <Button type="button" onClick={handleAddColumn} size="sm" className="shrink-0">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {newColumns.map((col, idx) => (
                      <motion.div key={idx} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-secondary/50 border border-border/30">
                        <GripVertical className="h-4 w-4 text-muted-foreground/50" />
                        <span className="text-sm text-foreground flex-1 font-medium">{col.name}</span>
                        <Badge variant="outline" className="border-accent/30 text-accent text-xs">
                          / {col.total}
                        </Badge>
                        <button onClick={() => handleRemoveColumn(idx)}
                          className="p-1 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                  {newColumns.length === 0 && (
                    <p className="text-xs text-destructive">Add at least one column</p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddSubjectOpen(false)}>Cancel</Button>
                <Button onClick={handleAddSubject} className="gap-2">
                  <Plus className="h-4 w-4" /> Create Subject
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Subject Dialog */}
          <AlertDialog open={!!deleteSubjectId} onOpenChange={() => setDeleteSubjectId(null)}>
            <AlertDialogContent className="glass-card-premium border-border/50">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-foreground">Delete Subject</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete the subject and all associated marks. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteSubject} className="bg-destructive hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    );
  }

  // MARKS ENTRY
  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
      </div>
      <div className="relative container px-4 py-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          {renderBreadcrumbs()}
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => { setViewMode('subjects'); setSelectedSubject(null); }}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                  {selectedSubject?.subject_name}
                  <Badge variant="outline" className="text-xs border-primary/30 text-primary ml-2">
                    {selectedSubject?.subject_code}
                  </Badge>
                </h1>
                <p className="text-muted-foreground text-sm">{selectedBatchName} — Enter marks for each student</p>
              </div>
            </div>
            <Button onClick={handleSaveAllMarks} disabled={isSaving}
              className={`gap-2 min-w-[140px] transition-all duration-500 ${
                isSaved 
                  ? 'bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/25' 
                  : 'bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25'
              }`}>
              {isSaving ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              ) : isSaved ? (
                <><CheckCircle className="h-4 w-4" /> Saved!</>
              ) : (
                <><Save className="h-4 w-4" /> Save All Marks</>
              )}
            </Button>
          </div>
        </motion.div>

        {/* Column Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-2">
          {selectedSubject?.columns.map((col, i) => (
            <span key={i} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-primary/10 to-accent/5 border border-primary/20 text-sm text-foreground font-medium">
              {col} <span className="text-accent font-bold">/ {selectedSubject.column_totals[col] || 0}</span>
            </span>
          ))}
          <span className="px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/20 text-sm text-accent font-semibold">
            Total / {getMaxTotal()}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-secondary/50 border border-border/30 text-sm text-muted-foreground font-medium">
            Result (click to override)
          </span>
        </motion.div>

        {/* Marks Table */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="glass-card-premium rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-secondary/30">
                  <th className="text-left px-4 py-4 text-sm font-semibold text-foreground min-w-[180px]">Student</th>
                  {selectedSubject?.columns.map((col, i) => (
                    <th key={i} className="text-center px-3 py-4 text-sm font-semibold text-foreground min-w-[120px]">
                      <div className="flex flex-col items-center gap-0.5">
                        <span>{col}</span>
                        <span className="text-xs font-normal text-accent">Max: {selectedSubject.column_totals[col] || 0}</span>
                      </div>
                    </th>
                  ))}
                  <th className="text-center px-3 py-4 text-sm font-bold text-accent min-w-[110px]">Total</th>
                  <th className="text-center px-3 py-4 text-sm font-bold text-foreground min-w-[110px]">Result</th>
                </tr>
              </thead>
              <tbody>
                {studentsLoading ? (
                  <tr>
                    <td colSpan={100} className="text-center py-12 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading students...
                    </td>
                  </tr>
                ) : !students || students.length === 0 ? (
                  <tr>
                    <td colSpan={100} className="text-center py-12 text-muted-foreground">
                      No students in this batch
                    </td>
                  </tr>
                ) : (
                  students.map((student, idx) => {
                    const total = getTotal(student.id);
                    const max = getMaxTotal();
                    const result = getResultStatus(student.id);
                    const override = passStatus[student.id] || 'auto';
                    return (
                      <motion.tr key={student.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.02 }}
                        className="border-b border-border/20 hover:bg-secondary/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                              {student.full_name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-foreground text-sm">{student.full_name}</p>
                              <p className="text-xs text-muted-foreground">{student.roll_number}</p>
                            </div>
                          </div>
                        </td>
                        {selectedSubject?.columns.map((col, i) => {
                          const colMax = selectedSubject.column_totals[col] || 0;
                          return (
                            <td key={i} className="text-center px-3 py-3">
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  value={marksData[student.id]?.[col] ?? 0}
                                  onChange={e => handleMarkChange(student.id, col, e.target.value)}
                                  className="w-16 h-11 text-center rounded-lg border border-border/50 bg-secondary/30 text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
                                  style={{ fontSize: '16px' }}
                                  min="0"
                                  max={colMax}
                                />
                                <span className="text-xs text-muted-foreground font-medium">/{colMax}</span>
                              </div>
                            </td>
                          );
                        })}
                        <td className="text-center px-3 py-3">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-lg font-bold text-accent">{total}</span>
                            <span className="text-[10px] text-muted-foreground">/ {max}</span>
                          </div>
                        </td>
                        <td className="text-center px-3 py-3">
                          <button
                            onClick={() => cyclePassStatus(student.id)}
                            title={override === 'auto' ? 'Auto (click to override Pass)' : override === 'pass' ? 'Manual Pass (click to set Fail)' : 'Manual Fail (click to revert Auto)'}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                              result === 'PASS' 
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30' 
                                : result === 'FAIL'
                                ? 'bg-red-500/20 text-red-400 border-red-500/40 hover:bg-red-500/30'
                                : 'bg-secondary text-muted-foreground border-border/30'
                            }`}>
                            {result}
                            {override !== 'auto' && <span className="text-[9px] opacity-70">●</span>}
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Marks;
