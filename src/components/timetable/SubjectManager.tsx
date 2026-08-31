import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BookMarked, Plus, Trash2, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { notifyDbError } from "@/lib/dbErrors";
import { useBatchSubjects } from "@/hooks/useBatchSubjects";

interface Props {
  batchId: string;
  batchName: string;
}

const accents = [
  "from-primary/25 via-primary/10 to-transparent border-primary/30 text-primary",
  "from-accent/25 via-accent/10 to-transparent border-accent/30 text-accent",
  "from-warning/25 via-warning/10 to-transparent border-warning/30 text-warning",
  "from-info/25 via-info/10 to-transparent border-info/30 text-info",
];

export const SubjectManager = ({ batchId, batchName }: Props) => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const { data: subjects, isLoading } = useBatchSubjects(batchId);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["batch-subjects", batchId] });
  };

  const addSubject = useMutation({
    mutationFn: async () => {
      const clean = name.trim();
      if (!clean) throw new Error("Subject name is required");
      const { error } = await supabase.from("batch_subjects").insert({
        batch_id: batchId,
        name: clean,
        code: code.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      setCode("");
      invalidate();
      toast({ title: "Subject added", description: "It is now available in the timetable dropdown." });
    },
    onError: (e) => notifyDbError(e, "add subject"),
  });

  const deleteSubject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("batch_subjects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: "Subject removed" });
    },
    onError: (e) => notifyDbError(e, "remove subject"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 rounded-xl border-primary/30 text-primary hover:bg-primary/10">
          <BookMarked className="h-4 w-4" />
          Subjects
          {subjects && subjects.length > 0 && (
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{subjects.length}</Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg w-[95vw] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Subjects — {batchName}
          </DialogTitle>
          <DialogDescription>
            Define the subjects for this batch once. The timetable only allows these subjects, and attendance
            is locked to whatever is scheduled for the day.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-[1fr,auto] gap-3 items-end">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Subject name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Structures"
              style={{ fontSize: "16px" }}
              className="h-11 rounded-xl"
              onKeyDown={(e) => {
                if (e.key === "Enter" && name.trim()) addSubject.mutate();
              }}
            />
          </div>
          <div className="space-y-1.5 w-24">
            <Label className="text-xs text-muted-foreground">Code</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="DS"
              style={{ fontSize: "16px" }}
              className="h-11 rounded-xl"
            />
          </div>
        </div>
        <Button
          onClick={() => addSubject.mutate()}
          disabled={!name.trim() || addSubject.isPending}
          className="gap-2 rounded-xl w-full"
        >
          {addSubject.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add subject
        </Button>

        <ScrollArea className="max-h-72 pr-2">
          {isLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : !subjects?.length ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No subjects yet — add the first one above.
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {subjects.map((s, i) => (
                  <motion.div
                    key={s.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className={`flex items-center gap-3 rounded-xl border bg-gradient-to-r p-3 ${accents[i % accents.length]}`}
                  >
                    <div className="h-9 w-9 shrink-0 rounded-lg bg-background/40 flex items-center justify-center text-xs font-bold font-mono">
                      {(s.code || s.name).slice(0, 3).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{s.name}</p>
                      {s.code && <p className="text-[11px] text-muted-foreground font-mono">{s.code}</p>}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      onClick={() => deleteSubject.mutate(s.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
