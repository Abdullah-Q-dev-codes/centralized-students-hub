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
    icon: "bg-primary-glow/20 text-primary-glow ring-primary-glow/50",
    wash: "from-primary-glow/30",
    glow: "bg-primary-glow/30",
    line: "from-primary-glow via-primary-glow/75 to-transparent",
    border: "group-hover:border-primary-glow/50 group-hover:shadow-primary-glow/25",
  },
  accent: {
    icon: "bg-accent-glow/20 text-accent-glow ring-accent-glow/50",
    wash: "from-accent-glow/30",
    glow: "bg-accent-glow/30",
    line: "from-accent-glow via-accent-glow/75 to-transparent",
    border: "group-hover:border-accent-glow/50 group-hover:shadow-accent-glow/25",
  },
  warm: {
    icon: "bg-warning-glow/20 text-warning-glow ring-warning-glow/50",
    wash: "from-warning-glow/28",
    glow: "bg-warning-glow/28",
    line: "from-warning-glow via-warning-glow/75 to-transparent",
    border: "group-hover:border-warning-glow/50 group-hover:shadow-warning-glow/25",
  },
  cool: {
    icon: "bg-info-glow/20 text-info-glow ring-info-glow/50",
    wash: "from-info-glow/28",
    glow: "bg-info-glow/28",
    line: "from-info-glow via-info-glow/75 to-transparent",
    border: "group-hover:border-info-glow/50 group-hover:shadow-info-glow/25",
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