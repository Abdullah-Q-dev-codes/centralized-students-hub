
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  gradient?: "primary" | "accent" | "warm" | "cool";
  delay?: number;
}

export const StatsCard = ({ 
  title, 
  value, 
  icon: Icon, 
  gradient = "primary",
  delay = 0 
}: StatsCardProps) => {
  const gradients = {
    primary: "from-primary/20 via-primary/10 to-transparent",
    accent: "from-accent/20 via-accent/10 to-transparent",
    warm: "from-warning/20 via-warning/10 to-transparent",
    cool: "from-info/20 via-info/10 to-transparent",
  };

  const iconColors = {
    primary: "text-primary bg-primary/20 ring-primary/30",
    accent: "text-accent bg-accent/20 ring-accent/30",
    warm: "text-warning bg-warning/20 ring-warning/30",
    cool: "text-info bg-info/20 ring-info/30",
  };

  const glowColors = {
    primary: "group-hover:shadow-primary/20",
    accent: "group-hover:shadow-accent/20",
    warm: "group-hover:shadow-warning/20",
    cool: "group-hover:shadow-info/20",
  };

  const borderAccents = {
    primary: "group-hover:border-primary/40",
    accent: "group-hover:border-accent/40",
    warm: "group-hover:border-warning/40",
    cool: "group-hover:border-info/40",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
      className={`group relative overflow-hidden glass-card-premium p-6 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-2xl border border-border/30 ${glowColors[gradient]} ${borderAccents[gradient]}`}
    >
      {/* Background gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradients[gradient]} opacity-40 group-hover:opacity-80 transition-opacity duration-500`} />
      
      {/* Animated corner accent */}
      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl ${gradients[gradient]} rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
      
      <div className="relative flex items-center gap-4">
        <motion.div 
          className={`p-4 rounded-2xl ring-2 ${iconColors[gradient]} transition-all duration-300 group-hover:scale-110 group-hover:ring-4`}
          whileHover={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 0.4 }}
        >
          <Icon className="h-6 w-6" />
        </motion.div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground font-semibold tracking-widest uppercase">{title}</p>
          <p className="text-3xl font-bold text-foreground tracking-tight">{value}</p>
        </div>
      </div>
      
      {/* Bottom accent line */}
      <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${gradients[gradient]} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
    </motion.div>
  );
};