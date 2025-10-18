import { cn } from "@/lib/utils";

interface CircularProgressProps {
  percentage: number;
  size?: number;
}

export const CircularProgress = ({ percentage, size = 80 }: CircularProgressProps) => {
  const getColor = () => {
    if (percentage < 50) return "text-red-500";
    if (percentage >= 50 && percentage < 75) return "text-yellow-500";
    return "text-green-500";
  };

  const getBgColor = () => {
    if (percentage < 50) return "text-red-500/20";
    if (percentage >= 50 && percentage < 75) return "text-yellow-500/20";
    return "text-green-500/20";
  };

  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          className={cn("transition-all duration-300", getBgColor())}
          strokeWidth="6"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className={cn("transition-all duration-300", getColor())}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      <span className={cn("absolute text-lg font-semibold", getColor())}>
        {percentage.toFixed(1)}%
      </span>
    </div>
  );
};
