import { motion } from "framer-motion";
import { UserRound, Building2, Shield } from "lucide-react";

const ACCOUNT_TYPES = [
  { value: "user", label: "Job Seeker", icon: UserRound },
  { value: "recruiter", label: "Recruiter", icon: Building2 },
  { value: "admin", label: "Admin", icon: Shield },
];

// Role selector shared by the Signup and Login pages
export default function AccountTypePicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-2 mb-4" role="radiogroup" aria-label="Account type">
      {ACCOUNT_TYPES.map((t) => {
        const active = value === t.value;
        return (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.value)}
            className={`relative flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition ${
              active ? "border-transparent text-white" : "border-gray-200 text-gray-700 hover:border-blue-300"
            }`}
          >
            {active && (
              <motion.span
                layoutId="account-type"
                className="absolute inset-0 rounded-xl bg-blue-600 hover:bg-blue-700 shadow-lg"
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
              />
            )}
            <t.icon className="relative h-5 w-5" />
            <span className="relative text-sm font-semibold">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
