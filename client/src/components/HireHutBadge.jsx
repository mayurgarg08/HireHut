import { Sparkles } from "lucide-react";

// Marks content posted directly on HireHut by a recruiter or admin
export default function HireHutBadge({ className = "" }) {
  return (
    <span
      title="Posted on HireHut by a verified recruiter"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm ${className}`}
    >
      <Sparkles className="h-2.5 w-2.5" /> HireHut
    </span>
  );
}
