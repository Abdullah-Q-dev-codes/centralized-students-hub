import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Users, UserPlus, Trash2, ChevronRight, Eye, Edit, Mail, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import type { Batch, Student } from "@/types/database.types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  const [newStudent, setNewStudent] = useState({
    full_name: "",
    roll_number: "",
    email: "",
    phone_number: "",
  });

  // Fetch all batches
  const { data: batches, isLoading: isLoadingBatches } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("batches")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return data as Batch[];
    },
  });

  // Fetch students for selected batch
  const { data: batchStudents, isLoading: isLoadingStudents } = useQuery({
    queryKey: ["batch-students", selectedBatch?.id],
    queryFn: async () => {
      if (!selectedBatch) return [];
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("batch_id", selectedBatch.id)
        .order("roll_number", { ascending: true });
      if (error) throw error;
      return data as Student[];
    },
    enabled: !!selectedBatch,
  });

  // Add new batch
  const addBatchMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("batches")
        .insert({ name: newBatchName, year: newBatchYear });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      setIsAddBatchOpen(false);
      setNewBatchName("");
      toast({ title: "Batch added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add batch", variant: "destructive" });
    },
  });

  // Add student to batch
  const addStudentMutation = useMutation({
    mutationFn: async () => {
      if (!selectedBatch) return;
      const { error } = await supabase.from("students").insert({
        ...newStudent,
        batch_id: selectedBatch.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setIsAddStudentOpen(false);
      setNewStudent({ full_name: "", roll_number: "", email: "", phone_number: "" });
      toast({ title: "Student added to batch" });
    },
    onError: () => {
      toast({ title: "Failed to add student", variant: "destructive" });
    },
  });

  // Remove student from batch
  const removeStudentMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setDeleteStudentId(null);
      toast({ title: "Student removed successfully" });
    },
    onError: () => {
      toast({ title: "Failed to remove student", variant: "destructive" });
    },
  });

  // Update student mutation
  const updateStudentMutation = useMutation({
    mutationFn: async (student: Student) => {
      const { error } = await supabase
        .from("students")
        .update({
          full_name: student.full_name,
          roll_number: student.roll_number,
          email: student.email,
          phone_number: student.phone_number,
        })
        .eq("id", student.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-students", selectedBatch?.id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setEditStudent(null);
      toast({ title: "Student updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update student", variant: "destructive" });
    },
  });

  // Generate colors for student cards
  const getStudentColors = (name: string) => {
    const colors = [
      { bg: "bg-primary/20", text: "text-primary", ring: "ring-primary/30" },
      { bg: "bg-accent/20", text: "text-accent", ring: "ring-accent/30" },
      { bg: "bg-blue-500/20", text: "text-blue-500", ring: "ring-blue-500/30" },
      { bg: "bg-amber-500/20", text: "text-amber-500", ring: "ring-amber-500/30" },
    ];
    const colorIndex = name.charCodeAt(0) % colors.length;
    return colors[colorIndex];
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" onClick={() => selectedBatch ? setSelectedBatch(null) : navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {selectedBatch ? "Back to Batches" : "Back to Dashboard"}
            </Button>
            <h1 className="text-3xl font-semibold text-foreground">
              {selectedBatch ? `${selectedBatch.name} (${selectedBatch.year})` : "Batches"}
            </h1>
          </div>

          {!selectedBatch ? (
            // Batch List View
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {isLoadingBatches ? (
                <p className="text-muted-foreground">Loading batches...</p>
              ) : (
                <>
                  {batches?.map((batch) => (
                    <motion.div
                      key={batch.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Card
                        className="cursor-pointer hover:border-primary/30 transition-all duration-300 group relative overflow-hidden"
                        onClick={() => setSelectedBatch(batch)}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative">
                          <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">{batch.name}</CardTitle>
                          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center ring-2 ring-primary/20">
                            <Users className="h-5 w-5 text-primary" />
                          </div>
                        </CardHeader>
                        <CardContent className="relative">
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">Year: {batch.year}</p>
                            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}

                  {/* Add Batch Card */}
                  <Dialog open={isAddBatchOpen} onOpenChange={setIsAddBatchOpen}>
                    <DialogTrigger asChild>
                      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                        <Card className="cursor-pointer hover:border-primary/30 transition-all duration-300 border-dashed group">
                          <CardHeader className="flex flex-row items-center justify-center space-y-0 h-full min-h-[140px]">
                            <div className="flex flex-col items-center gap-2 text-muted-foreground group-hover:text-primary transition-colors">
                              <div className="h-12 w-12 rounded-xl bg-muted/50 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                                <Plus className="h-6 w-6" />
                              </div>
                              <span className="font-medium">Add New Batch</span>
                            </div>
                          </CardHeader>
                        </Card>
                      </motion.div>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Batch</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Batch Name</Label>
                          <Input
                            value={newBatchName}
                            onChange={(e) => setNewBatchName(e.target.value)}
                            placeholder="e.g., MCA-D"
                          />
                        </div>
                        <div>
                          <Label>Year</Label>
                          <Input
                            type="number"
                            value={newBatchYear}
                            onChange={(e) => setNewBatchYear(parseInt(e.target.value))}
                          />
                        </div>
                        <Button
                          onClick={() => addBatchMutation.mutate()}
                          disabled={!newBatchName || addBatchMutation.isPending}
                          className="w-full"
                        >
                          Add Batch
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </div>
          ) : (
            // Batch Detail View with enhanced student cards
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-medium">Students</h2>
                  <p className="text-sm text-muted-foreground">
                    {batchStudents?.length || 0} student{batchStudents?.length !== 1 ? 's' : ''} in this batch
                  </p>
                </div>
                <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add Student
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Student to {selectedBatch.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Full Name</Label>
                        <Input
                          value={newStudent.full_name}
                          onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                          placeholder="Enter full name"
                        />
                      </div>
                      <div>
                        <Label>Roll Number</Label>
                        <Input
                          value={newStudent.roll_number}
                          onChange={(e) => setNewStudent({ ...newStudent, roll_number: e.target.value })}
                          placeholder="Enter roll number"
                        />
                      </div>
                      <div>
                        <Label>Email</Label>
                        <Input
                          type="email"
                          value={newStudent.email}
                          onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                          placeholder="Enter email"
                        />
                      </div>
                      <div>
                        <Label>Phone Number (Optional)</Label>
                        <Input
                          value={newStudent.phone_number}
                          onChange={(e) => setNewStudent({ ...newStudent, phone_number: e.target.value })}
                          placeholder="Enter phone number"
                        />
                      </div>
                      <Button
                        onClick={() => addStudentMutation.mutate()}
                        disabled={!newStudent.full_name || !newStudent.roll_number || !newStudent.email || addStudentMutation.isPending}
                        className="w-full"
                      >
                        Add Student
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {isLoadingStudents ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : batchStudents && batchStudents.length > 0 ? (
                <div className="grid gap-3">
                  {batchStudents.map((student, index) => {
                    const color = getStudentColors(student.full_name);
                    return (
                      <motion.div
                        key={student.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.05 }}
                        className="group relative p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all duration-300"
                      >
                        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        
                        <div className="relative flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1">
                            <div className={`h-11 w-11 rounded-xl ${color.bg} flex items-center justify-center ring-2 ${color.ring} transition-transform duration-300 group-hover:scale-105`}>
                              <span className={`text-lg font-bold ${color.text}`}>
                                {student.full_name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="space-y-0.5 flex-1">
                              <p className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
                                {student.full_name}
                              </p>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1.5">
                                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                                  {student.roll_number}
                                </span>
                                <span className="hidden sm:inline">•</span>
                                <span className="hidden sm:inline truncate">{student.email}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            {/* View Button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                              onClick={() => setViewStudent(student)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {/* Edit Button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10"
                              onClick={() => setEditStudent(student)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            
                            {/* Delete Button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteStudentId(student.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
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

      {/* View Student Dialog */}
      <Dialog open={!!viewStudent} onOpenChange={(open) => !open && setViewStudent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-xl ${viewStudent ? getStudentColors(viewStudent.full_name).bg : ''} flex items-center justify-center`}>
                <span className={`text-lg font-bold ${viewStudent ? getStudentColors(viewStudent.full_name).text : ''}`}>
                  {viewStudent?.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
              Student Details
            </DialogTitle>
          </DialogHeader>
          {viewStudent && (
            <div className="space-y-4 py-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Full Name</Label>
                <p className="font-medium text-foreground">{viewStudent.full_name}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Roll Number</Label>
                <p className="font-medium text-foreground">{viewStudent.roll_number}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Mail className="h-3 w-3" /> Email
                </Label>
                <p className="font-medium text-foreground">{viewStudent.email}</p>
              </div>
              {viewStudent.phone_number && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Phone className="h-3 w-3" /> Phone Number
                  </Label>
                  <p className="font-medium text-foreground">{viewStudent.phone_number}</p>
                </div>
              )}
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <p className="font-medium text-foreground capitalize">{viewStudent.status}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Enrollment Date</Label>
                <p className="font-medium text-foreground">{new Date(viewStudent.enrollment_date).toLocaleDateString()}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewStudent(null)}>Close</Button>
            <Button onClick={() => { setEditStudent(viewStudent); setViewStudent(null); }}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog open={!!editStudent} onOpenChange={(open) => !open && setEditStudent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
            <DialogDescription>Update student information</DialogDescription>
          </DialogHeader>
          {editStudent && (
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={editStudent.full_name}
                  onChange={(e) => setEditStudent({ ...editStudent, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Roll Number</Label>
                <Input
                  value={editStudent.roll_number}
                  onChange={(e) => setEditStudent({ ...editStudent, roll_number: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={editStudent.email}
                  onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input
                  value={editStudent.phone_number || ''}
                  onChange={(e) => setEditStudent({ ...editStudent, phone_number: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditStudent(null)}>Cancel</Button>
            <Button 
              onClick={() => editStudent && updateStudentMutation.mutate(editStudent)}
              disabled={updateStudentMutation.isPending}
            >
              {updateStudentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Student Dialog */}
      <Dialog open={!!deleteStudentId} onOpenChange={(open) => !open && setDeleteStudentId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Student</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this student? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteStudentId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteStudentId && removeStudentMutation.mutate(deleteStudentId)}
              disabled={removeStudentMutation.isPending}
            >
              {removeStudentMutation.isPending ? "Removing..." : "Remove Student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Batches;
