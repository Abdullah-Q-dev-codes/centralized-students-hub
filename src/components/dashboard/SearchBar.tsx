
import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export const SearchBar = ({ value, onChange }: SearchBarProps) => {
  return (
    <div className="relative">
      <input
        type="text"
        placeholder="Search students..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-10 pr-4 py-2 border-2 border-[#0ea5e9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#38bdf8] w-64 transition-all bg-white text-[#1e3a8a] shadow-sm"
      />
      <Search className="absolute left-3 top-2.5 text-[#3b82f6] h-5 w-5" />
    </div>
  );
};
