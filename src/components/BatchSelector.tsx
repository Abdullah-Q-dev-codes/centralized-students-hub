import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Users } from "lucide-react";

interface Batch {
  id: string;
  name: string;
  year: number;
}

interface BatchSelectorProps {
  onSelectBatch: (batchId: string, batchName: string) => void;
  title?: string;
  description?: string;
}

export const BatchSelector = ({ 
  onSelectBatch, 
  title = "Select Batch",
  description = "Choose a batch to continue"
}: BatchSelectorProps) => {
  const { data: batches, isLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('batches')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as Batch[];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
        <p className="text-muted-foreground mt-1">{description}</p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {batches?.map((batch, index) => (
          <motion.div
            key={batch.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <button
              onClick={() => onSelectBatch(batch.id, batch.name)}
              className="w-full p-6 rounded-xl border border-border bg-card hover:border-primary hover:shadow-lg transition-all duration-300 text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
                    {batch.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">Year: {batch.year}</p>
                </div>
              </div>
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
