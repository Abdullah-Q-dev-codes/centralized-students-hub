import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Plus, Users, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import type { Batch, Student } from "@/types/database.types";

const Batches = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [isAddBatchOpen, setIsAddBatchOpen] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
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

  // Check if batch is MCA-A (default batch with existing students)
  const isMCAA = selectedBatch?.name === "MCA-A";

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
                    <Card
                      key={batch.id}
                      className="cursor-pointer hover:border-primary transition-colors"
                      onClick={() => setSelectedBatch(batch)}
                    >
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-lg font-medium">{batch.name}</CardTitle>
                        <Users className="h-5 w-5 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">Year: {batch.year}</p>
                      </CardContent>
                    </Card>
                  ))}

                  {/* Add Batch Card */}
                  <Dialog open={isAddBatchOpen} onOpenChange={setIsAddBatchOpen}>
                    <DialogTrigger asChild>
                      <Card className="cursor-pointer hover:border-primary transition-colors border-dashed">
                        <CardHeader className="flex flex-row items-center justify-center space-y-0 h-full min-h-[120px]">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Plus className="h-5 w-5" />
                            <span>Add Batch</span>
                          </div>
                        </CardHeader>
                      </Card>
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
            // Batch Detail View
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-medium">Students</h2>
                {!isMCAA && (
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
                        >
                          Add Student
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {isLoadingStudents ? (
                <p className="text-muted-foreground">Loading students...</p>
              ) : batchStudents && batchStudents.length > 0 ? (
                <div className="grid gap-4">
                  {batchStudents.map((student, index) => (
                    <Card key={student.id}>
                      <CardContent className="flex items-center gap-4 py-4">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-medium">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{student.full_name}</p>
                          <p className="text-sm text-muted-foreground">Roll: {student.roll_number}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                    <Users className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No students in this batch yet.</p>
                    {!isMCAA && (
                      <Button
                        variant="outline"
                        className="mt-4"
                        onClick={() => setIsAddStudentOpen(true)}
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add First Student
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Batches;
