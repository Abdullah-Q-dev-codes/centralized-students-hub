
import { Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export const SearchBar = ({ value, onChange }: SearchBarProps) => {
  return (
    <div className="relative group w-full sm:w-auto">
      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/20 to-accent/20 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300" />
      <div className="relative flex items-center">
        <Search className="absolute left-4 text-muted-foreground h-5 w-5 group-focus-within:text-primary transition-colors duration-200" />
        <input
          type="text"
          placeholder="Search students..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full sm:w-72 pl-11 pr-10 py-3 text-base glass-card rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-200"
        />

        <AnimatePresence>
          {value && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => onChange("")}
              className="absolute right-3 p-1 rounded-full hover:bg-muted transition-colors"
            >
              <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
