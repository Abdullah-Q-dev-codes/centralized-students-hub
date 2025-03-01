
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
      className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-cyan-500"
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-orange-100 rounded-lg">
          <Icon className="h-6 w-6 text-orange-500" />
        </div>
        <div>
          <p className="text-sm text-blue-400">{title}</p>
          <p className="text-2xl font-semibold text-blue-600">{value}</p>
        </div>
      </div>
    </motion.div>
  );
};
