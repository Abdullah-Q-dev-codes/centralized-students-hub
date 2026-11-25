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
    icon: "bg-primary/12 text-primary ring-primary/25",
    wash: "from-primary/12",
    border: "group-hover:border-primary/35",
  },
  accent: {
    icon: "bg-accent/12 text-accent ring-accent/25",
    wash: "from-accent/12",
    border: "group-hover:border-accent/35",
  },
  warm: {
    icon: "bg-warning/12 text-warning ring-warning/25",
    wash: "from-warning/12",
    border: "group-hover:border-warning/35",
  },
  cool: {
    icon: "bg-info/12 text-info ring-info/25",
    wash: "from-info/12",
    border: "group-hover:border-info/35",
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
      className={`group relative isolate overflow-hidden rounded-xl border border-border/70 bg-card/90 p-4 shadow-sm transition-colors duration-200 sm:p-5 ${tone.border}`}
    >
      <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br ${tone.wash} via-transparent to-transparent opacity-70`} />
      <div className="flex items-center gap-3 sm:gap-4">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${tone.icon}`}>
          <Icon className="h-5 w-5" />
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