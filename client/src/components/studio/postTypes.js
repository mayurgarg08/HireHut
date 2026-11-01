import { Briefcase, GraduationCap, BookOpen, Trophy, Newspaper } from "lucide-react";

// Visual identity + form schema for each content type.
// Field `name`s map 1:1 to the server Post model.
export const POST_TYPES = {
  job: {
    label: "Job",
    plural: "Jobs",
    icon: Briefcase,
    gradient: "from-indigo-500 to-blue-500",
    soft: "bg-indigo-50 text-indigo-700",
    orgLabel: "Company",
    page: "/jobs",
    fields: [
      { name: "title", label: "Job title", required: true, placeholder: "Senior Frontend Engineer", span: 2 },
      { name: "organization", label: "Company", required: true, placeholder: "Acme Inc." },
      { name: "logo", label: "Company logo URL", type: "url", placeholder: "https://…/logo.png" },
      { name: "location", label: "Location", placeholder: "Bangalore" },
      { name: "workMode", label: "Work mode", type: "select", options: ["Remote", "In-office", "Hybrid"] },
      { name: "employmentType", label: "Employment type", type: "select", options: ["Full Time", "Part Time", "Contract", "Freelance"] },
      { name: "experience", label: "Experience", type: "select", options: ["0-2 years", "2-5 years", "5+ years"] },
      { name: "salaryMin", label: "Min salary (₹ / year)", type: "number", placeholder: "800000" },
      { name: "salaryMax", label: "Max salary (₹ / year)", type: "number", placeholder: "1500000" },
      { name: "openings", label: "Openings", type: "number", placeholder: "1" },
      { name: "deadline", label: "Apply by", type: "date" },
      { name: "applyUrl", label: "Application link", type: "url", required: true, placeholder: "https://careers.acme.com/123 or mailto:jobs@acme.com", span: 2 },
      { name: "tags", label: "Skills", type: "tags", placeholder: "React, TypeScript, GraphQL", span: 2 },
      { name: "description", label: "Description", type: "textarea", placeholder: "What will they do? Who are you looking for?", span: 2 },
    ],
  },
  internship: {
    label: "Internship",
    plural: "Internships",
    icon: GraduationCap,
    gradient: "from-blue-500 to-cyan-500",
    soft: "bg-blue-50 text-blue-700",
    orgLabel: "Company",
    page: "/internships",
    fields: [
      { name: "title", label: "Internship role", required: true, placeholder: "Product Design Intern", span: 2 },
      { name: "organization", label: "Company", required: true, placeholder: "Acme Inc." },
      { name: "logo", label: "Company logo URL", type: "url", placeholder: "https://…/logo.png" },
      { name: "location", label: "Location", placeholder: "Pune" },
      { name: "workMode", label: "Work mode", type: "select", options: ["Remote", "In-office", "Hybrid"], required: true },
      { name: "stipend", label: "Stipend (₹ / month)", type: "number", placeholder: "15000" },
      { name: "duration", label: "Duration", placeholder: "3 months" },
      { name: "openings", label: "Openings", type: "number", placeholder: "2" },
      { name: "deadline", label: "Apply by", type: "date" },
      { name: "applyUrl", label: "Application link", type: "url", required: true, placeholder: "https://…", span: 2 },
      { name: "tags", label: "Skills", type: "tags", placeholder: "Figma, UX Research", span: 2 },
      { name: "description", label: "Description", type: "textarea", span: 2 },
    ],
  },
  course: {
    label: "Course",
    plural: "Courses",
    icon: BookOpen,
    gradient: "from-emerald-500 to-teal-500",
    soft: "bg-emerald-50 text-emerald-700",
    orgLabel: "Platform / Instructor",
    page: "/courses",
    fields: [
      { name: "title", label: "Course title", required: true, placeholder: "Full-Stack Web Development Bootcamp", span: 2 },
      { name: "organization", label: "Platform / Instructor", required: true, placeholder: "HireHut Academy" },
      { name: "category", label: "Category", type: "select", options: ["Development", "Design", "Data Science", "Business", "Marketing", "IT & Software", "Personal Development"] },
      { name: "coverImage", label: "Thumbnail URL", type: "url", placeholder: "https://…/cover.jpg", span: 2 },
      { name: "level", label: "Level", type: "select", options: ["Beginner", "Intermediate", "Advanced", "All Levels"] },
      { name: "duration", label: "Duration (hours)", type: "number", placeholder: "24" },
      { name: "price", label: "Price (₹, 0 = free)", type: "number", placeholder: "0" },
      { name: "language", label: "Language", placeholder: "English" },
      { name: "applyUrl", label: "Enroll link", type: "url", required: true, placeholder: "https://…", span: 2 },
      { name: "tags", label: "Topics", type: "tags", placeholder: "React, Node.js", span: 2 },
      { name: "description", label: "Description", type: "textarea", span: 2 },
    ],
  },
  competition: {
    label: "Competition",
    plural: "Competitions",
    icon: Trophy,
    gradient: "from-amber-500 to-orange-500",
    soft: "bg-amber-50 text-amber-700",
    orgLabel: "Organizer",
    page: "/competitions",
    fields: [
      { name: "title", label: "Competition name", required: true, placeholder: "HireHut Hack 2026", span: 2 },
      { name: "organization", label: "Organizer", required: true, placeholder: "Acme Inc." },
      { name: "logo", label: "Organizer logo URL", type: "url" },
      { name: "coverImage", label: "Banner URL", type: "url", placeholder: "https://…/banner.jpg", span: 2 },
      { name: "startDate", label: "Starts", type: "date" },
      { name: "endDate", label: "Ends", type: "date" },
      { name: "deadline", label: "Registration closes", type: "date" },
      { name: "prize", label: "Prize pool (₹)", type: "number", placeholder: "100000" },
      { name: "level", label: "Level", type: "select", options: ["Beginner", "Intermediate", "Advanced", "All Levels"] },
      { name: "category", label: "Format", type: "select", options: ["Hackathon", "Coding Challenge", "AI/ML Challenge", "Case Study", "Quiz", "Design Challenge"] },
      { name: "applyUrl", label: "Registration link", type: "url", required: true, span: 2 },
      { name: "tags", label: "Tags", type: "tags", placeholder: "Web3, AI", span: 2 },
      { name: "description", label: "Description", type: "textarea", span: 2 },
    ],
  },
  article: {
    label: "Article",
    plural: "Articles",
    icon: Newspaper,
    gradient: "from-pink-500 to-purple-500",
    soft: "bg-pink-50 text-pink-700",
    orgLabel: "Author",
    page: "/articles",
    fields: [
      { name: "title", label: "Headline", required: true, placeholder: "5 things recruiters look for in a resume", span: 2 },
      { name: "organization", label: "Author name", required: true },
      { name: "readingTime", label: "Reading time (min)", type: "number", placeholder: "Auto" },
      { name: "coverImage", label: "Cover image URL", type: "url", span: 2 },
      { name: "description", label: "Summary", type: "textarea", rows: 2, placeholder: "One or two lines shown on the card", span: 2 },
      { name: "content", label: "Article body", type: "textarea", rows: 10, placeholder: "Write your article here…", span: 2 },
      { name: "applyUrl", label: "Or link to an external article", type: "url", placeholder: "https://medium.com/…", span: 2 },
      { name: "tags", label: "Tags", type: "tags", placeholder: "career, resume", span: 2 },
    ],
  },
};

export const TYPE_KEYS = Object.keys(POST_TYPES);

export const STATUS_STYLES = {
  published: "bg-emerald-100 text-emerald-700",
  draft: "bg-gray-100 text-gray-600",
  closed: "bg-rose-100 text-rose-700",
};

export const formatINR = (n) =>
  n == null || n === "" ? "" : `₹${Number(n).toLocaleString("en-IN")}`;

export const formatLPA = (min, max) => {
  const lpa = (v) => (v / 100000).toFixed(v % 100000 ? 1 : 0);
  if (min && max) return `₹${lpa(min)}–${lpa(max)} LPA`;
  if (max || min) return `₹${lpa(max || min)} LPA`;
  return "Not Disclosed";
};
