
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
      className="bg-[#1A1F2C] p-6 rounded-xl shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-black/30 transition-shadow border border-[#8B5CF6]/40"
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-[#333333] rounded-lg">
          <Icon className="h-6 w-6 text-[#F97316]" />
        </div>
        <div>
          <p className="text-sm text-[#8B5CF6] font-medium">{title}</p>
          <p className="text-2xl font-semibold text-white">{value}</p>
        </div>
      </div>
    </motion.div>
  );
};
