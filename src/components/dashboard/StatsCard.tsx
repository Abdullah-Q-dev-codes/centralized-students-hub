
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
    primary: "text-primary bg-primary/20",
    accent: "text-accent bg-accent/20",
    warm: "text-warning bg-warning/20",
    cool: "text-info bg-info/20",
  };

  const glowColors = {
    primary: "group-hover:shadow-primary/20",
    accent: "group-hover:shadow-accent/20",
    warm: "group-hover:shadow-warning/20",
    cool: "group-hover:shadow-info/20",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`group relative overflow-hidden glass-card p-6 rounded-2xl cursor-pointer transition-shadow duration-300 hover:shadow-2xl ${glowColors[gradient]}`}
    >
      {/* Background gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradients[gradient]} opacity-50 group-hover:opacity-100 transition-opacity duration-300`} />
      
      {/* Animated glow orb */}
      <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br ${gradients[gradient]} blur-3xl opacity-0 group-hover:opacity-60 transition-opacity duration-500`} />
      
      <div className="relative flex items-center gap-4">
        <div className={`p-3.5 rounded-xl ${iconColors[gradient]} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground font-medium tracking-wide uppercase">{title}</p>
          <p className="text-3xl font-bold text-foreground tracking-tight">{value}</p>
        </div>
      </div>
    </motion.div>
  );
};
