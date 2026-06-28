import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { notifyDbError } from "@/lib/dbErrors";
import {
  ArrowLeft, Plus, Users, UserPlus, Trash2, ChevronRight, Eye, Edit,
  Mail, Phone, GraduationCap, MapPin, Droplet, Calendar, User, BookOpen, IdCard,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import type { Batch, Student } from "@/types/database.types";

type NewStudent = {
  full_name: string;
  roll_number: string;
  email: string;
  phone_number: string;
  class_section: string;
  course: string;
  year_of_study: string;
  blood_group: string;
  address: string;
  date_of_birth: string;
  gender: string;
  parent_name: string;
  parent_phone: string;
};

const emptyStudent: NewStudent = {
  full_name: "", roll_number: "", email: "", phone_number: "",
  class_section: "", course: "", year_of_study: "", blood_group: "",
  address: "", date_of_birth: "", gender: "", parent_name: "", parent_phone: "",
};

const ACCENTS = [
  { grad: "from-primary via-primary/80 to-accent", text: "text-primary", chip: "bg-primary/15 text-primary border-primary/30" },
  { grad: "from-accent via-accent/80 to-primary", text: "text-accent", chip: "bg-accent/15 text-accent border-accent/30" },
  { grad: "from-info via-info/80 to-primary", text: "text-info", chip: "bg-info/15 text-info border-info/30" },
  { grad: "from-warning via-warning/80 to-accent", text: "text-warning", chip: "bg-warning/15 text-warning border-warning/30" },
];

const accentFor = (s: string) => ACCENTS[(s?.charCodeAt(0) || 0) % ACCENTS.length];

const Batches = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [isAddBatchOpen, setIsAddBatchOpen] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [deleteStudentId, setDeleteStudentId] = useState<string | null>(null);
  const [viewStudent, setViewStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [newBatchName, setNewBatchName] = useState("");
  const [newBatchYear, setNewBatchYear] = useState(new Date().getFullYear());
  const [newStudent, setNewStudent] = useState<NewStudent>(emptyStudent);

  const { data: batches, isLoading: isLoadingBatches } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("batches").select("*").order("name", { ascending: true });
      if (error) throw error;
      return data as Batch[];
    },
  });

  const { data: batchStudents, isLoading: isLoadingStudents } = useQuery({
    queryKey: ["batch-students", selectedBatch?.id],
    queryFn: async () => {
      if (!selectedBatch) return [];
      const { data, error } = await supabase
        .from("students").select("*").eq("batch_id", selectedBatch.id)
        .order("roll_number", { ascending: true });
      if (error) throw error;
      const { sortByRollTail } = await import('@/lib/sortStudents');
      return sortByRollTail(data as Student[]) as Student[];
    },
    enabled: !!selectedBatch,
  });

  const addBatchMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("batches").insert({ name: newBatchName, year: newBatchYear });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      setIsAddBatchOpen(false);
      setNewBatchName("");
      toast({ title: "Batch added successfully" });
    },
    onError: (e: any) => notifyDbError(e, "add a batch"),
  });

  const addStudentMutation = useMutation({
    mutationFn: async () => {
      if (!selectedBatch) return;
      const payload: any = { batch_id: selectedBatch.id };
      Object.entries(newStudent).forEach(([k, v]) => { payload[k] = v === "" ? null : v; });
      payload.full_name = newStudent.full_name;
      payload.roll_number = newStudent.roll_number;
      payload.email = newStudent.email;
      const { error } = await supabase.from("students").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setIsAddStudentOpen(false);
      setNewStudent(emptyStudent);
      toast({ title: "Student added to batch" });
    },
    onError: (e: any) => notifyDbError(e, "add a student"),
  });

  const removeStudentMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const { error } = await supabase.from("students").delete().eq("id", studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setDeleteStudentId(null);
      toast({ title: "Student removed successfully" });
    },
    onError: (e: any) => notifyDbError(e, "remove this student"),
  });

  const updateStudentMutation = useMutation({
    mutationFn: async (student: Student) => {
      const { error } = await supabase.from("students").update({
        full_name: student.full_name,
        roll_number: student.roll_number,
        email: student.email,
        phone_number: student.phone_number || null,
        class_section: student.class_section || null,
        course: student.course || null,
        year_of_study: student.year_of_study || null,
        blood_group: student.blood_group || null,
        address: student.address || null,
        date_of_birth: student.date_of_birth || null,
        gender: student.gender || null,
        parent_name: student.parent_name || null,
        parent_phone: student.parent_phone || null,
      }).eq("id", student.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setEditStudent(null);
      toast({ title: "Student updated successfully" });
    },
    onError: (e: any) => notifyDbError(e, "update this student"),
  });

  return (
    <div className="min-h-screen bg-background relative">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      <div className="container px-4 py-8 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex items-center gap-4 mb-8">
            <Button variant="outline" size="icon" onClick={() => selectedBatch ? setSelectedBatch(null) : navigate("/")} data-readonly-safe="true">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold gradient-text">
                  {selectedBatch ? `${selectedBatch.name}` : "Batches"}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {selectedBatch ? `Year ${selectedBatch.year} · ${batchStudents?.length || 0} students` : "Manage your batches and students"}
                </p>
              </div>
            </div>
          </div>

          {!selectedBatch ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {isLoadingBatches ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="glass-card rounded-2xl aspect-square sm:aspect-[5/4] shimmer" />
                ))
              ) : (
                <>
                  {batches?.map((batch, index) => {
                    const a = ACCENTS[index % ACCENTS.length];
                    const letter = batch.name?.charAt(0).toUpperCase() || "?";
                    const watermark = batch.name?.toUpperCase() || "MCA";
                    return (
                      <motion.button
                        key={batch.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.35, delay: index * 0.06 }}
                        whileHover={{ y: -4 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setSelectedBatch(batch)} data-readonly-safe="true"
                        className="group relative overflow-hidden rounded-2xl aspect-square sm:aspect-[5/4] p-4 sm:p-6 text-left glass-card border border-border/40 transition-all duration-300 hover:shadow-2xl"
                      >
                        <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${a.grad}`} />
                        <span
                          aria-hidden
                          className="absolute -bottom-4 -right-2 text-[3.5rem] sm:text-[5.5rem] font-black leading-none tracking-tighter text-foreground/[0.05] select-none pointer-events-none"
                        >
                          {watermark}
                        </span>
                        <div className="relative h-full flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className={`h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br ${a.grad} flex items-center justify-center text-xl sm:text-2xl font-extrabold text-white shadow-lg`}>
                              {letter}
                            </div>
                            <ChevronRight className="h-4 w-4 text-foreground/40 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                          </div>
                          <div className="space-y-1.5 sm:space-y-2 mt-3">
                            <h3 className="text-sm sm:text-lg font-bold text-foreground truncate group-hover:gradient-text transition-colors">
                              {batch.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold border ${a.chip} flex items-center gap-1`}>
                                <Calendar className="h-3 w-3" /> Year {batch.year}
                              </span>
                            </div>
                            <div className="flex items-center justify-between pt-1.5 border-t border-border/30">
                              <span className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                                Manage
                              </span>
                              <Users className="h-3.5 w-3.5 text-foreground/60" />
                            </div>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}

                  <Dialog open={isAddBatchOpen} onOpenChange={setIsAddBatchOpen}>
                    <DialogTrigger asChild>
                      <motion.button
                        whileHover={{ y: -4 }}
                        whileTap={{ scale: 0.97 }}
                        className="group relative overflow-hidden rounded-2xl aspect-square sm:aspect-[5/4] p-4 sm:p-6 glass-card border-2 border-dashed border-border/60 hover:border-primary/50 transition-all duration-300 flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-primary"
                      >
                        <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-muted/40 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                          <Plus className="h-6 w-6" />
                        </div>
                        <span className="font-semibold text-sm sm:text-base">Add New Batch</span>
                      </motion.button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Add New Batch</DialogTitle></DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Batch Name</Label>
                          <Input value={newBatchName} onChange={(e) => setNewBatchName(e.target.value)} placeholder="e.g., MCA-D" />
                        </div>
                        <div>
                          <Label>Year</Label>
                          <Input type="number" value={newBatchYear} onChange={(e) => setNewBatchYear(parseInt(e.target.value))} />
                        </div>
                        <Button onClick={() => addBatchMutation.mutate()} disabled={!newBatchName || addBatchMutation.isPending} className="w-full">
                          Add Batch
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </div>
          ) : (
            // Batch Detail View - student card grid (directory-style)
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-foreground">Student Directory</h2>
                  <p className="text-sm text-muted-foreground">
                    {batchStudents?.length || 0} student{batchStudents?.length !== 1 ? 's' : ''} enrolled
                  </p>
                </div>
                <Button onClick={() => setIsAddStudentOpen(true)} className="bg-gradient-to-r from-primary to-accent hover:opacity-90">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </div>

              {isLoadingStudents ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="glass-card rounded-2xl p-5 h-44 shimmer" />
                  ))}
                </div>
              ) : batchStudents && batchStudents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {batchStudents.map((student, index) => {
                    const a = accentFor(student.full_name);
                    return (
                      <motion.div
                        key={student.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.04 }}
                        className="group glass-card rounded-2xl overflow-hidden hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 relative"
                      >
                        <div className={`h-2 bg-gradient-to-r ${a.grad}`} />
                        <div className="p-4 space-y-3">
                          <div className="flex items-start gap-3">
                            <div className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${a.grad} flex items-center justify-center text-white text-xl font-bold shadow-lg shrink-0`}>
                              {student.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                {student.full_name}
                              </p>
                              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                <IdCard className="h-3 w-3" /> {student.roll_number}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {student.course && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${a.chip}`}>
                                {student.course}
                              </span>
                            )}
                            {student.class_section && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-muted/40 text-muted-foreground border-border">
                                Section {student.class_section}
                              </span>
                            )}
                            {student.year_of_study && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-muted/40 text-muted-foreground border-border">
                                {student.year_of_study}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-border/40">
                            <span className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[120px]">{student.email}</span>
                            </span>
                            <div className="flex items-center gap-0.5">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" onClick={() => setViewStudent(student)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-info hover:bg-info/10" onClick={() => setEditStudent(student)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteStudentId(student.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                      <Users className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-1">No students yet</h3>
                    <p className="text-sm text-muted-foreground mb-4">Add your first student to this batch</p>
                    <Button onClick={() => setIsAddStudentOpen(true)}>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add First Student
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Add Student Dialog */}
      <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Add Student to {selectedBatch?.name}
            </DialogTitle>
            <DialogDescription>Fill in the student's personal and academic details</DialogDescription>
          </DialogHeader>
          <StudentForm value={newStudent} onChange={setNewStudent} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddStudentOpen(false)}>Cancel</Button>
            <Button
              onClick={() => addStudentMutation.mutate()}
              disabled={!newStudent.full_name || !newStudent.roll_number || !newStudent.email || addStudentMutation.isPending}
              className="bg-gradient-to-r from-primary to-accent"
            >
              {addStudentMutation.isPending ? "Adding..." : "Add Student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Student – ID Card style */}
      <Dialog open={!!viewStudent} onOpenChange={(open) => !open && setViewStudent(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden bg-transparent border-0 shadow-none">
          {viewStudent && <IDCard student={viewStudent} batch={selectedBatch} onEdit={() => { setEditStudent(viewStudent); setViewStudent(null); }} onClose={() => setViewStudent(null)} />}
        </DialogContent>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog open={!!editStudent} onOpenChange={(open) => !open && setEditStudent(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-info" />
              Edit Student
            </DialogTitle>
            <DialogDescription>Update student information and details</DialogDescription>
          </DialogHeader>
          {editStudent && (
            <StudentForm
              value={{
                full_name: editStudent.full_name || "",
                roll_number: editStudent.roll_number || "",
                email: editStudent.email || "",
                phone_number: editStudent.phone_number || "",
                class_section: editStudent.class_section || "",
                course: editStudent.course || "",
                year_of_study: editStudent.year_of_study || "",
                blood_group: editStudent.blood_group || "",
                address: editStudent.address || "",
                date_of_birth: editStudent.date_of_birth || "",
                gender: editStudent.gender || "",
                parent_name: editStudent.parent_name || "",
                parent_phone: editStudent.parent_phone || "",
              }}
              onChange={(v) => setEditStudent({ ...editStudent, ...v })}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStudent(null)}>Cancel</Button>
            <Button
              onClick={() => editStudent && updateStudentMutation.mutate(editStudent)}
              disabled={updateStudentMutation.isPending}
              className="bg-gradient-to-r from-primary to-accent"
            >
              {updateStudentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteStudentId} onOpenChange={(open) => !open && setDeleteStudentId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Student</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteStudentId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteStudentId && removeStudentMutation.mutate(deleteStudentId)} disabled={removeStudentMutation.isPending}>
              {removeStudentMutation.isPending ? "Removing..." : "Remove Student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ---------- Reusable Student Form ---------- */
const StudentForm = ({ value, onChange }: { value: NewStudent; onChange: (v: NewStudent) => void }) => {
  const set = (k: keyof NewStudent, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5 py-2">
      <Section title="Personal Information" icon={<User className="h-4 w-4" />}>
        <Field label="Full Name *">
          <Input value={value.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Enter full name" />
        </Field>
        <Field label="Date of Birth">
          <Input type="date" value={value.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
        </Field>
        <Field label="Gender">
          <Select value={value.gender} onValueChange={(v) => set("gender", v)}>
            <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Blood Group">
          <Select value={value.blood_group} onValueChange={(v) => set("blood_group", v)}>
            <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
            <SelectContent>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section title="Academic Information" icon={<BookOpen className="h-4 w-4" />}>
        <Field label="Roll Number *">
          <Input value={value.roll_number} onChange={(e) => set("roll_number", e.target.value)} placeholder="e.g., 22MCA001" />
        </Field>
        <Field label="Course">
          <Select value={value.course} onValueChange={(v) => set("course", v)}>
            <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
            <SelectContent>
              {["MCA", "BCA", "MBA", "BBA", "B.Tech", "M.Tech", "B.Sc", "M.Sc", "B.Com", "M.Com"].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Class / Section">
          <Select value={value.class_section} onValueChange={(v) => set("class_section", v)}>
            <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
            <SelectContent>
              {["A", "B", "C", "D", "E"].map((s) => (
                <SelectItem key={s} value={s}>Section {s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Year of Study">
          <Select value={value.year_of_study} onValueChange={(v) => set("year_of_study", v)}>
            <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
            <SelectContent>
              {["1st Year", "2nd Year", "3rd Year", "4th Year"].map((y) => (
                <SelectItem key={y} value={y}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section title="Contact Information" icon={<Phone className="h-4 w-4" />}>
        <Field label="Email *">
          <Input type="email" value={value.email} onChange={(e) => set("email", e.target.value)} placeholder="student@example.com" />
        </Field>
        <Field label="Phone Number">
          <Input type="tel" value={value.phone_number} onChange={(e) => set("phone_number", e.target.value)} placeholder="+91 XXXXXXXXXX" />
        </Field>
        <Field label="Parent / Guardian Name">
          <Input value={value.parent_name} onChange={(e) => set("parent_name", e.target.value)} placeholder="Enter parent's name" />
        </Field>
        <Field label="Parent / Guardian Phone">
          <Input type="tel" value={value.parent_phone} onChange={(e) => set("parent_phone", e.target.value)} placeholder="+91 XXXXXXXXXX" />
        </Field>
        <Field label="Address" full>
          <Textarea rows={2} value={value.address} onChange={(e) => set("address", e.target.value)} placeholder="Enter full address" />
        </Field>
      </Section>
    </div>
  );
};

const Section = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-2 text-sm font-semibold text-primary">
      <span className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">{icon}</span>
      {title}
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
  </div>
);

const Field = ({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) => (
  <div className={`space-y-1.5 ${full ? "sm:col-span-2" : ""}`}>
    <Label className="text-xs font-medium">{label}</Label>
    {children}
  </div>
);

/* ---------- ID Card View ---------- */
const IDCard = ({ student, batch, onEdit, onClose }: { student: Student; batch: Batch | null; onEdit: () => void; onClose: () => void }) => {
  const a = accentFor(student.full_name);
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0, rotateY: -10 }}
      animate={{ scale: 1, opacity: 1, rotateY: 0 }}
      transition={{ duration: 0.4 }}
      className="relative rounded-3xl overflow-hidden shadow-2xl bg-card border border-border/40"
    >
      {/* Header band */}
      <div className={`relative bg-gradient-to-br ${a.grad} p-5 text-white overflow-hidden`}>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="absolute -bottom-12 -left-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-80">EduTrack</p>
              <p className="text-xs font-semibold">Student Identity Card</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur uppercase tracking-wider">
            {student.status}
          </span>
        </div>
      </div>

      {/* Avatar */}
      <div className="relative px-6 -mt-10 flex items-end gap-4">
        <div className={`h-24 w-24 rounded-2xl bg-gradient-to-br ${a.grad} ring-4 ring-card flex items-center justify-center text-white text-4xl font-black shadow-xl`}>
          {student.full_name.charAt(0).toUpperCase()}
        </div>
        <div className="pb-2 min-w-0">
          <p className="font-bold text-lg text-foreground truncate">{student.full_name}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <IdCard className="h-3 w-3" /> {student.roll_number}
          </p>
        </div>
      </div>

      {/* Tags */}
      <div className="px-6 pt-4 flex flex-wrap gap-1.5">
        {batch && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${a.chip}`}>{batch.name}</span>
        )}
        {student.course && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-primary/10 text-primary border-primary/30">{student.course}</span>
        )}
        {student.class_section && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-accent/10 text-accent border-accent/30">Section {student.class_section}</span>
        )}
        {student.year_of_study && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-info/10 text-info border-info/30">{student.year_of_study}</span>
        )}
      </div>

      {/* Details grid */}
      <div className="px-6 py-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Info icon={<Mail className="h-3.5 w-3.5" />} label="Email" value={student.email} />
        <Info icon={<Phone className="h-3.5 w-3.5" />} label="Phone" value={student.phone_number} />
        <Info icon={<Droplet className="h-3.5 w-3.5" />} label="Blood Group" value={student.blood_group} accent />
        <Info icon={<Calendar className="h-3.5 w-3.5" />} label="Date of Birth" value={student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : null} />
        <Info icon={<User className="h-3.5 w-3.5" />} label="Gender" value={student.gender} />
        <Info icon={<Calendar className="h-3.5 w-3.5" />} label="Enrolled" value={new Date(student.enrollment_date).toLocaleDateString()} />
        <Info icon={<User className="h-3.5 w-3.5" />} label="Parent / Guardian" value={student.parent_name} />
        <Info icon={<Phone className="h-3.5 w-3.5" />} label="Parent Phone" value={student.parent_phone} />
        {student.address && (
          <div className="col-span-2">
            <Info icon={<MapPin className="h-3.5 w-3.5" />} label="Address" value={student.address} />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 pb-5 pt-2 flex items-center justify-between border-t border-border/40 bg-muted/20">
        <p className="text-[10px] text-muted-foreground tracking-widest uppercase">Authorised · Non-Transferable</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
          <Button size="sm" onClick={onEdit} className="bg-gradient-to-r from-primary to-accent">
            <Edit className="h-3.5 w-3.5 mr-1.5" /> Edit
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

const Info = ({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value?: string | null; accent?: boolean }) => (
  <div className="space-y-0.5 min-w-0">
    <p className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
      {icon} {label}
    </p>
    <p className={`text-sm font-semibold truncate ${accent ? "text-destructive" : "text-foreground"}`}>
      {value || <span className="text-muted-foreground/60 font-normal">—</span>}
    </p>
  </div>
);

export default Batches;
