import { motion } from "framer-motion";
import { Globe2, MapPin, Layers } from "lucide-react";

export const REGIONS = [
  { value: "All", label: "All", icon: Layers },
  { value: "India", label: "India", icon: MapPin },
  { value: "International", label: "International", icon: Globe2 },
];

const INDIA = /india|bengaluru|bangalore|mumbai|delhi|hyderabad|pune|chennai|kolkata|noida|gurgaon|gurugram|ahmedabad|jaipur|kochi|indore|chandigarh/i;

// Region of an item: sources set it; HireHut posts are inferred from their location
export const regionOf = (item, location) => item.region || (INDIA.test(location || "") ? "India" : "International");

// Pill switcher for India / International opportunities (used on Jobs and Internships)
export default function RegionTabs({ value, onChange, counts = {}, id }) {
  return (
    <div className="inline-flex rounded-2xl bg-white/15 p-1 backdrop-blur" role="tablist">
      {REGIONS.map((r) => {
        const active = value === r.value;
        return (
          <button
            key={r.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(r.value)}
            className={`relative flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              active ? "text-indigo-700" : "text-white/90 hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`region-${id}`}
                className="absolute inset-0 rounded-xl bg-white shadow"
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
              />
            )}
            <r.icon className="relative h-4 w-4" />
            <span className="relative">{r.label}</span>
            {counts[r.value] != null && (
              <span className={`relative rounded-full px-1.5 text-xs ${active ? "bg-indigo-50" : "bg-white/20"}`}>
                {counts[r.value]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
