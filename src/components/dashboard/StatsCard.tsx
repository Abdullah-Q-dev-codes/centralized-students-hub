import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { useEffect } from "react";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  gradient?: "primary" | "accent" | "warm" | "cool";
  delay?: number;
}

const AnimatedValue = ({ value }: { value: string }) => {
  const match = value.match(/^([\d,.]+)(.*)$/);
  const numeric = match ? Number.parseFloat(match[1].replace(/,/g, "")) || 0 : 0;
  const suffix = match?.[2] || "";
  const valueMotion = useMotionValue(0);
  const spring = useSpring(valueMotion, { duration: 900, bounce: 0 });
  const display = useTransform(spring, (current) => Math.round(current).toLocaleString() + suffix);

  useEffect(() => {
    valueMotion.set(numeric);
  }, [numeric, valueMotion]);

  return <motion.span>{match ? display : value}</motion.span>;
};

const tones = {
  primary: {
    icon: "bg-primary/24 text-primary ring-primary/45",
    wash: "from-primary/24",
    glow: "bg-primary/24",
    line: "from-primary via-primary/65 to-transparent",
    border: "group-hover:border-primary/45 group-hover:shadow-primary/15",
  },
  accent: {
    icon: "bg-accent/24 text-accent ring-accent/45",
    wash: "from-accent/24",
    glow: "bg-accent/24",
    line: "from-accent via-accent/65 to-transparent",
    border: "group-hover:border-accent/45 group-hover:shadow-accent/15",
  },
  warm: {
    icon: "bg-warning/24 text-warning ring-warning/45",
    wash: "from-warning/24",
    glow: "bg-warning/24",
    line: "from-warning via-warning/65 to-transparent",
    border: "group-hover:border-warning/45 group-hover:shadow-warning/15",
  },
  cool: {
    icon: "bg-info/24 text-info ring-info/45",
    wash: "from-info/24",
    glow: "bg-info/24",
    line: "from-info via-info/65 to-transparent",
    border: "group-hover:border-info/45 group-hover:shadow-info/15",
  },
};

export const StatsCard = ({
  title,
  value,
  icon: Icon,
  gradient = "primary",
  delay = 0,
}: StatsCardProps) => {
  const tone = tones[gradient];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`group relative isolate overflow-hidden rounded-xl border border-border/70 bg-card/90 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-5 ${tone.border}`}
    >
      <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br ${tone.wash} via-transparent to-transparent opacity-90`} />
      <div aria-hidden className={`pointer-events-none absolute -right-8 -top-10 -z-10 h-24 w-24 rounded-full blur-2xl ${tone.glow}`} />
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${tone.line} opacity-90`} />
      <div className="relative z-10 flex items-center gap-3 sm:gap-4">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${tone.icon}`}>
          <Icon className={`h-5 w-5 ${tone.icon.split(" ")[1]}`} />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
            <AnimatedValue value={value} />
          </p>
        </div>
      </div>
    </motion.div>
  );
};