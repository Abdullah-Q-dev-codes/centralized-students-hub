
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
        className="pl-10 pr-4 py-2 border border-[#8B5CF6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/50 w-64 transition-all bg-[#222222] text-white shadow-md"
      />
      <Search className="absolute left-3 top-2.5 text-[#8B5CF6] h-5 w-5" />
    </div>
  );
};
