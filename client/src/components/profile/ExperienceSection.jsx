import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Briefcase, Plus, Pencil, Trash2, X, MapPin, Loader2 } from "lucide-react";
import axiosInstance from "../../api/axios";

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Internship", "Freelance", "Contract", "Apprenticeship", "Self-employed"];
const WORK_MODES = ["On-site", "Hybrid", "Remote"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const EMPTY = {
  title: "",
  company: "",
  employmentType: "",
  location: "",
  workMode: "",
  startDate: "",
  endDate: "",
  current: false,
  description: "",
  skills: "",
};

const currentMonth = () => new Date().toISOString().slice(0, 7);

// "2024-03" -> "Mar 2024"
const formatMonth = (ym) => {
  if (!ym) return "";
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

// LinkedIn-style duration, counting both the start and end months: "1 yr 3 mos"
export const durationLabel = (start, end) => {
  if (!start) return "";
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = (end || currentMonth()).split("-").map(Number);
  const months = Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, m && `${m} mo${m > 1 ? "s" : ""}`].filter(Boolean).join(" ");
};

const inputClass =
  "w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-400";

export default function ExperienceSection({ experience = [], onSaved }) {
  const [editing, setEditing] = useState(null); // null | { index, form }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmIndex, setConfirmIndex] = useState(null);
  const [expanded, setExpanded] = useState({});

  // Current roles first, then most recent start date
  const sorted = useMemo(
    () =>
      experience
        .map((exp, index) => ({ exp, index }))
        .sort((a, b) => Number(b.exp.current) - Number(a.exp.current) || (b.exp.startDate || "").localeCompare(a.exp.startDate || "")),
    [experience]
  );

  const save = async (list) => {
    setSaving(true);
    setError("");
    try {
      const res = await axiosInstance.put("/profile/update", { experience: list });
      onSaved(res.data.data);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setError("");
    setEditing({ index: -1, form: { ...EMPTY } });
  };

  const openEdit = (index) => {
    const exp = experience[index];
    setError("");
    setEditing({ index, form: { ...EMPTY, ...exp, skills: (exp.skills || []).join(", ") } });
  };

  const submit = async (e) => {
    e.preventDefault();
    const f = editing.form;
    if (!f.title.trim() || !f.company.trim() || !f.startDate) {
      setError("Title, company and start date are required.");
      return;
    }
    if (!f.current && !f.endDate) {
      setError("Add an end date, or tick \"I currently work here\".");
      return;
    }
    if (!f.current && f.endDate < f.startDate) {
      setError("End date can't be before the start date.");
      return;
    }

    const entry = {
      title: f.title.trim(),
      company: f.company.trim(),
      employmentType: f.employmentType,
      location: f.location.trim(),
      workMode: f.workMode,
      startDate: f.startDate,
      endDate: f.current ? "" : f.endDate,
      current: f.current,
      description: f.description.trim(),
      skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15),
    };
    if (f._id) entry._id = f._id;

    const list = [...experience];
    if (editing.index === -1) list.push(entry);
    else list[editing.index] = entry;

    if (await save(list)) setEditing(null);
  };

  const remove = async (index) => {
    setConfirmIndex(null);
    await save(experience.filter((_, i) => i !== index));
  };

  const set = (field, value) => setEditing((ed) => ({ ...ed, form: { ...ed.form, [field]: value } }));

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-blue-600" />
          Experience
        </h3>
        <button onClick={openAdd} className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium text-sm" aria-label="Add experience">
          <Plus className="w-5 h-5" /> Add
        </button>
      </div>

      {error && !editing && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {sorted.length === 0 ? (
        <button
          onClick={openAdd}
          className="w-full rounded-xl border-2 border-dashed border-gray-200 py-8 text-center hover:border-blue-300 hover:bg-blue-50/40 transition"
        >
          <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="font-medium text-gray-600">Add your internships and jobs</p>
          <p className="text-sm text-gray-400">Show recruiters what you've worked on</p>
        </button>
      ) : (
        <ul className="divide-y divide-gray-100">
          <AnimatePresence initial={false}>
            {sorted.map(({ exp, index }) => {
              const long = (exp.description || "").length > 220;
              const open = expanded[index];
              return (
                <motion.li
                  key={exp._id || index}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="group flex gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-lg font-bold text-white">
                    {exp.company?.charAt(0)?.toUpperCase() || "?"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-gray-900">{exp.title}</h4>
                        <p className="text-sm text-gray-700">
                          {exp.company}
                          {exp.employmentType && <span className="text-gray-500"> · {exp.employmentType}</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
                        <button onClick={() => openEdit(index)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600" aria-label={`Edit ${exp.title}`}>
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setConfirmIndex(index)} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${exp.title}`}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-gray-500">
                      {formatMonth(exp.startDate)} – {exp.current ? "Present" : formatMonth(exp.endDate)}
                      <span> · {durationLabel(exp.startDate, exp.current ? "" : exp.endDate)}</span>
                    </p>
                    {(exp.location || exp.workMode) && (
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {[exp.location, exp.workMode].filter(Boolean).join(" · ")}
                      </p>
                    )}

                    {exp.description && (
                      <p className="mt-2 whitespace-pre-line text-sm text-gray-700">
                        {long && !open ? `${exp.description.slice(0, 220).trimEnd()}… ` : exp.description}
                        {long && (
                          <button onClick={() => setExpanded((e) => ({ ...e, [index]: !open }))} className="font-medium text-gray-500 hover:text-blue-600">
                            {open ? " Show less" : "see more"}
                          </button>
                        )}
                      </p>
                    )}

                    {exp.skills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {exp.skills.map((s) => (
                          <span key={s} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {confirmIndex === index && (
                      <div className="mt-3 flex items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm">
                        <span className="text-red-700">Delete this experience?</span>
                        <button onClick={() => remove(index)} disabled={saving} className="font-semibold text-red-700 hover:underline">
                          Delete
                        </button>
                        <button onClick={() => setConfirmIndex(null)} className="text-gray-600 hover:underline">
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Add / edit modal */}
      <AnimatePresence>
        {editing && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !saving && setEditing(null)}
          >
            <motion.form
              onSubmit={submit}
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl"
              role="dialog"
              aria-label={editing.index === -1 ? "Add experience" : "Edit experience"}
            >
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h3 className="text-xl font-semibold">{editing.index === -1 ? "Add experience" : "Edit experience"}</h3>
                <button type="button" onClick={() => setEditing(null)} className="rounded-full p-1 hover:bg-gray-100" aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 overflow-y-auto px-6 py-5 md:grid-cols-2">
                <label className="md:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></span>
                  <input className={inputClass} value={editing.form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex: Software Engineering Intern" autoFocus />
                </label>
                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">Company <span className="text-red-500">*</span></span>
                  <input className={inputClass} value={editing.form.company} onChange={(e) => set("company", e.target.value)} placeholder="Ex: Infosys" />
                </label>
                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">Employment type</span>
                  <select className={inputClass} value={editing.form.employmentType} onChange={(e) => set("employmentType", e.target.value)}>
                    <option value="">Please select</option>
                    {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">Location</span>
                  <input className={inputClass} value={editing.form.location} onChange={(e) => set("location", e.target.value)} placeholder="Ex: Bengaluru, Karnataka" />
                </label>
                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">Location type</span>
                  <select className={inputClass} value={editing.form.workMode} onChange={(e) => set("workMode", e.target.value)}>
                    <option value="">Please select</option>
                    {WORK_MODES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>

                <label className="md:col-span-2 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.form.current}
                    onChange={(e) => set("current", e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span className="text-sm text-gray-700">I currently work here</span>
                </label>

                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">Start date <span className="text-red-500">*</span></span>
                  <input type="month" max={currentMonth()} className={inputClass} value={editing.form.startDate} onChange={(e) => set("startDate", e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block text-sm font-medium text-gray-700">End date {!editing.form.current && <span className="text-red-500">*</span>}</span>
                  <input
                    type="month"
                    min={editing.form.startDate || undefined}
                    disabled={editing.form.current}
                    className={inputClass}
                    value={editing.form.current ? "" : editing.form.endDate}
                    onChange={(e) => set("endDate", e.target.value)}
                  />
                  {editing.form.current && <span className="mt-1 block text-xs text-gray-400">Present</span>}
                </label>

                <label className="md:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-gray-700">Description</span>
                  <textarea
                    rows={4}
                    maxLength={2000}
                    className={`${inputClass} resize-y`}
                    value={editing.form.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="What did you work on? What did you achieve?"
                  />
                  <span className="mt-1 block text-right text-xs text-gray-400">{editing.form.description.length}/2000</span>
                </label>
                <label className="md:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-gray-700">Skills</span>
                  <input className={inputClass} value={editing.form.skills} onChange={(e) => set("skills", e.target.value)} placeholder="React, Node.js, SQL (comma separated)" />
                </label>
              </div>

              {error && <p className="px-6 text-sm text-red-600">{error}</p>}

              <div className="flex justify-end gap-2 border-t px-6 py-4">
                <button type="button" onClick={() => setEditing(null)} className="px-6 py-2 border rounded-lg">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
