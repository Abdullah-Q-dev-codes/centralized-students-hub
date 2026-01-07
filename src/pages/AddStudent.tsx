import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Batch } from "@/types/database.types";

const AddStudent = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");
  const [formData, setFormData] = useState({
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedBatchId) {
      toast({
        title: "Batch Required",
        description: "Please select a batch for the student.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.from("students").insert([{
        ...formData,
        batch_id: selectedBatchId,
      }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Student added successfully",
      });
      navigate("/batches");
    } catch (error) {
      console.error("Error adding student:", error);
      toast({
        title: "Error",
        description: "Failed to add student. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-card rounded-xl shadow-sm p-6 border border-border"
        >
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Add New Student</h1>
              <p className="text-sm text-muted-foreground">Select a batch and enter the student's details</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="batch">Select Batch *</Label>
                <Select value={selectedBatchId} onValueChange={setSelectedBatchId}>
                  <SelectTrigger className={!selectedBatchId ? "text-muted-foreground" : ""}>
                    <SelectValue placeholder="Choose a batch for the student" />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingBatches ? (
                      <SelectItem value="loading" disabled>Loading batches...</SelectItem>
                    ) : batches && batches.length > 0 ? (
                      batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.name} ({batch.year})
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>No batches available</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {!batches?.length && !isLoadingBatches && (
                  <p className="text-sm text-muted-foreground">
                    No batches found. <button type="button" onClick={() => navigate("/batches")} className="text-primary hover:underline">Create a batch first</button>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input
                  id="full_name"
                  required
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  placeholder="Enter student's full name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="roll_number">Roll Number *</Label>
                <Input
                  id="roll_number"
                  required
                  value={formData.roll_number}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, roll_number: e.target.value }))
                  }
                  placeholder="Enter roll number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="Enter email address"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone_number">Phone Number</Label>
                <Input
                  id="phone_number"
                  type="tel"
                  value={formData.phone_number}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, phone_number: e.target.value }))
                  }
                  placeholder="Enter phone number (optional)"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="submit" disabled={isLoading || !selectedBatchId}>
                  {isLoading ? "Adding..." : "Add Student"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddStudent;
