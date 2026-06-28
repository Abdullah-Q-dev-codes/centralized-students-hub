import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Users, GraduationCap, Calendar, ArrowRight, Sparkles } from "lucide-react";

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

const ACCENTS = [
  {
    badge: "from-primary to-primary/60 text-primary-foreground",
    border: "from-primary via-primary/60 to-primary/30",
    chip: "bg-primary/15 text-primary border-primary/30",
    glow: "hover:shadow-primary/30",
    ring: "ring-primary/30",
    bg: "from-primary/10 via-transparent to-transparent",
  },
  {
    badge: "from-accent to-accent/60 text-accent-foreground",
    border: "from-accent via-accent/60 to-accent/30",
    chip: "bg-accent/15 text-accent border-accent/30",
    glow: "hover:shadow-accent/30",
    ring: "ring-accent/30",
    bg: "from-accent/10 via-transparent to-transparent",
  },
  {
    badge: "from-[hsl(var(--warning))] to-[hsl(var(--warning))]/60 text-[hsl(var(--warning-foreground,0_0%_10%))]",
    border: "from-[hsl(var(--warning))] via-[hsl(var(--warning))]/60 to-[hsl(var(--warning))]/30",
    chip: "bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30",
    glow: "hover:shadow-[hsl(var(--warning))]/30",
    ring: "ring-[hsl(var(--warning))]/30",
    bg: "from-[hsl(var(--warning))]/10 via-transparent to-transparent",
  },
  {
    badge: "from-[hsl(var(--gold))] to-[hsl(var(--gold))]/60 text-background",
    border: "from-[hsl(var(--gold))] via-[hsl(var(--gold))]/60 to-[hsl(var(--gold))]/30",
    chip: "bg-[hsl(var(--gold))]/15 text-[hsl(var(--gold))] border-[hsl(var(--gold))]/30",
    glow: "hover:shadow-[hsl(var(--gold))]/30",
    ring: "ring-[hsl(var(--gold))]/30",
    bg: "from-[hsl(var(--gold))]/10 via-transparent to-transparent",
  },
];

export const BatchSelector = ({
  onSelectBatch,
  title = "Select Batch",
  description = "Choose a batch to continue",
}: BatchSelectorProps) => {
  const { data: batches, isLoading } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("batches").select("*").order("name");
      if (error) throw error;
      return data as Batch[];
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card rounded-2xl h-44 sm:h-56 shimmer" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/20">
          <GraduationCap className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold gradient-text-rainbow truncate">{title}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{description}</p>
        </div>
        {batches && (
          <span className="px-2.5 py-1 text-xs font-semibold bg-primary/10 text-primary rounded-full border border-primary/20 whitespace-nowrap">
            {batches.length} batches
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {batches?.map((batch, index) => {
          const accent = ACCENTS[index % ACCENTS.length];
          const letter = batch.name?.trim()?.charAt(0).toUpperCase() || "?";
          const watermark = batch.name?.trim().toUpperCase() || "MCA";
          return (
            <motion.button
              key={batch.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectBatch(batch.id, batch.name)}
              data-readonly-safe="true"
              className={`group relative overflow-hidden rounded-2xl aspect-square sm:aspect-[5/4] p-4 sm:p-6 text-left glass-card border border-border/40 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl ${accent.glow}`}
            >
              {/* Top accent strip */}
              <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${accent.border}`} />

              {/* Radial wash */}
              <div className={`absolute inset-0 bg-gradient-to-br ${accent.bg} opacity-80 pointer-events-none`} />

              {/* Faint giant letter watermark */}
              <span
                aria-hidden
                className="absolute -bottom-4 -right-2 text-[3.5rem] sm:text-[5.5rem] font-black leading-none tracking-tighter text-foreground/[0.05] select-none pointer-events-none"
              >
                {watermark}
              </span>

              {/* Content */}
              <div className="relative h-full flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br ${accent.badge} flex items-center justify-center text-xl sm:text-2xl font-extrabold shadow-lg ring-2 sm:ring-4 ${accent.ring}`}
                  >
                    {letter}
                  </div>
                  <Sparkles className="h-4 w-4 text-foreground/30 group-hover:text-foreground/60 transition-colors" />
                </div>

                <div className="space-y-1.5 sm:space-y-2 mt-3">
                  <h3 className="text-sm sm:text-lg font-bold text-foreground truncate group-hover:gradient-text-rainbow transition-colors">
                    {batch.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold border ${accent.chip} flex items-center gap-1`}>
                      <Calendar className="h-3 w-3" />
                      Year {batch.year}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-secondary/60 text-muted-foreground border border-border/40 flex items-center gap-1">
                      <Users className="h-3 w-3" /> Batch
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 sm:pt-2 border-t border-border/30">
                    <span className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      Open
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-foreground/60 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
