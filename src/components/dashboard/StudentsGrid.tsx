import { motion } from "framer-motion";
import type { Student, Batch } from "@/types/database.types";
import { BatchCell } from "./BatchCell";
import { Layers } from "lucide-react";
import { sortByRollTail } from "@/lib/sortStudents";

interface StudentsGridProps {
  title: string;
  students: Student[];
  batches: Batch[];
  isLoading: boolean;
}

export const StudentsGrid = ({ title, students, batches, isLoading }: StudentsGridProps) => {
  const sortedBatches = [...(batches || [])].sort((a, b) => a.name.localeCompare(b.name));

  const byBatch = new Map<string, Student[]>();
  for (const b of sortedBatches) byBatch.set(b.id, []);
  const unassigned: Student[] = [];
  for (const s of students || []) {
    if (s.batch_id && byBatch.has(s.batch_id)) byBatch.get(s.batch_id)!.push(s);
    else unassigned.push(s);
  }

  const cells: { batch: Batch | { id: string; name: string; year: number | null }; students: Student[] }[] =
    sortedBatches.map((b) => ({ batch: b, students: sortByRollTail(byBatch.get(b.id) || []) }));

  if (unassigned.length > 0) {
    cells.push({
      batch: { id: "__unassigned__", name: "Unassigned", year: null },
      students: sortByRollTail(unassigned),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Layers className="h-5 w-5 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        {!isLoading && (
          <span className="px-2.5 py-1 text-xs font-medium bg-secondary text-muted-foreground rounded-full border border-border/70">
            {cells.length} batches · {students?.length ?? 0} students
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-4 sm:p-5 h-[400px]">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-14 w-14 rounded-2xl bg-muted shimmer" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-1/2 rounded bg-muted shimmer" />
                  <div className="h-3 w-1/3 rounded bg-muted shimmer" />
                </div>
              </div>
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, j) => (
                  <div key={j} className="h-12 rounded-lg bg-muted/50 shimmer" />
                ))}
              </div>
            </div>
          ))
        ) : cells.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full flex flex-col items-center justify-center py-16 text-center glass-card rounded-2xl"
          >
            <div className="p-4 rounded-full bg-muted/50 mb-4">
              <Layers className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-medium">No batches found</p>
            <p className="text-sm text-muted-foreground/70 mt-1">Create a batch to get started</p>
          </motion.div>
        ) : (
          cells.map((cell, i) => (
            <BatchCell key={cell.batch.id} batch={cell.batch} students={cell.students} index={i} />
          ))
        )}
      </div>
    </div>
  );
};
