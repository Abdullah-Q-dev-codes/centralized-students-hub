import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  gradient?: "primary" | "accent" | "warm" | "cool";
  delay?: number;
}

// Animated counter — counts numeric portion smoothly, preserves suffix (%, etc.)
const AnimatedValue = ({ value }: { value: string }) => {
  const match = value.match(/^([\d,.]+)(.*)$/);
  if (!match) return <>{value}</>;
  const numeric = parseFloat(match[1].replace(/,/g, "")) || 0;
  const suffix = match[2];
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { duration: 1200, bounce: 0 });
  const display = useTransform(spring, (v) =>
    Math.round(v).toLocaleString() + suffix
  );
  useEffect(() => { mv.set(numeric); }, [numeric, mv]);
  return <motion.span>{display}</motion.span>;
};

export const StatsCard = ({
  title,
  value,
  icon: Icon,
  gradient = "primary",
  delay = 0,
}: StatsCardProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(50);
  const my = useMotionValue(50);

  const gradients = {
    primary: "from-primary/25 via-primary/10 to-transparent",
    accent: "from-accent/25 via-accent/10 to-transparent",
    warm: "from-warning/25 via-warning/10 to-transparent",
    cool: "from-info/25 via-info/10 to-transparent",
  };
  const iconColors = {
    primary: "text-primary bg-primary/20 ring-primary/30",
    accent: "text-accent bg-accent/20 ring-accent/30",
    warm: "text-warning bg-warning/20 ring-warning/30",
    cool: "text-info bg-info/20 ring-info/30",
  };
  const glowColors = {
    primary: "group-hover:shadow-primary/30",
    accent: "group-hover:shadow-accent/30",
    warm: "group-hover:shadow-warning/30",
    cool: "group-hover:shadow-info/30",
  };
  const borderAccents = {
    primary: "group-hover:border-primary/50",
    accent: "group-hover:border-accent/50",
    warm: "group-hover:border-warning/50",
    cool: "group-hover:border-info/50",
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set(((e.clientX - rect.left) / rect.width) * 100);
    my.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const spotlight = useTransform(
    [mx, my],
    ([x, y]) =>
      `radial-gradient(220px circle at ${x}% ${y}%, hsl(var(--primary) / 0.18), transparent 70%)`
  );

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
      onMouseMove={handleMove}
      className={`group relative overflow-hidden glass-card-premium p-4 sm:p-6 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-2xl border border-border/30 ${glowColors[gradient]} ${borderAccents[gradient]}`}
    >
      {/* Base gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradients[gradient]} opacity-50 group-hover:opacity-90 transition-opacity duration-500`} />

      {/* Cursor spotlight */}
      <motion.div
        style={{ background: spotlight }}
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
      />

      {/* Corner accent */}
      <div className={`absolute -top-8 -right-8 w-28 h-28 bg-gradient-to-bl ${gradients[gradient]} rounded-full blur-2xl opacity-40 group-hover:opacity-100 transition-opacity duration-500`} />

      <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <motion.div
          className={`relative p-3 sm:p-4 w-fit rounded-2xl ring-2 ${iconColors[gradient]} transition-all duration-300 group-hover:scale-110 group-hover:ring-4`}
          whileHover={{ rotate: [0, -8, 8, 0] }}
          transition={{ duration: 0.5 }}
        >
          <Icon className="h-5 w-5 sm:h-6 sm:w-6 relative z-10" />
        </motion.div>
        <div className="space-y-1 min-w-0">
          <p className="text-[10px] sm:text-xs text-muted-foreground font-semibold tracking-widest uppercase truncate">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight tabular-nums">
            <AnimatedValue value={value} />
          </p>
        </div>
      </div>


      {/* Bottom accent line */}
      <div className={`absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r ${gradients[gradient]} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
    </motion.div>
  );
};
