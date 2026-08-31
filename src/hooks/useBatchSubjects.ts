import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BatchSubject {
  id: string;
  batch_id: string;
  name: string;
  code: string | null;
}

/** Subjects configured for a batch — the single source of truth used by the
 *  timetable dropdowns and, through the timetable, by the attendance module. */
export const useBatchSubjects = (batchId: string | null) =>
  useQuery({
    queryKey: ["batch-subjects", batchId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("batch_subjects")
        .select("id, batch_id, name, code")
        .eq("batch_id", batchId!)
        .order("name");
      if (error) throw error;
      return (data || []) as BatchSubject[];
    },
    enabled: !!batchId,
  });
