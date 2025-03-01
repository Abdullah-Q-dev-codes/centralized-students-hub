
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
}

export const StatsCard = ({ title, value, icon: Icon }: StatsCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-[#0ea5e9]"
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-[#fff7ed] rounded-lg">
          <Icon className="h-6 w-6 text-[#f97316]" />
        </div>
        <div>
          <p className="text-sm text-[#3b82f6] font-medium">{title}</p>
          <p className="text-2xl font-semibold text-[#1e3a8a]">{value}</p>
        </div>
      </div>
    </motion.div>
  );
};
