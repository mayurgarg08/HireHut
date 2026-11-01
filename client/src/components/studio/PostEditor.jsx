import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Save, Send, Star, MapPin, Calendar, Eye, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "@/api/axios";
import { POST_TYPES, TYPE_KEYS, formatINR, formatLPA } from "./postTypes";

const DATE_FIELDS = ["deadline", "startDate", "endDate"];

const toFormState = (post, defaults) => {
  if (!post) return { ...defaults };
  const state = { ...post };
  DATE_FIELDS.forEach((f) => {
    state[f] = post[f] ? String(post[f]).slice(0, 10) : "";
  });
  state.tags = (post.tags || []).join(", ");
  return state;
};

export default function PostEditor({ open, post, initialType = "job", user, onClose, onSaved }) {
  const isEdit = Boolean(post?._id);
  const isAdmin = user?.role === "admin";
  const [type, setType] = useState(post?.type || initialType);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(null);

  useEffect(() => {
    if (!open) return;
    const t = post?.type || initialType;
    setType(t);
    setForm(
      toFormState(post, {
        organization: t === "article" ? user?.name || "" : user?.organization || "",
      })
    );
  }, [open, post, initialType, user]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const meta = POST_TYPES[type];
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const switchType = (t) => {
    setType(t);
    // Organization means "author" for articles, so swap the sensible default
    setForm((f) => ({
      ...f,
      organization:
        t === "article" ? user?.name || f.organization : f.organization === user?.name ? user?.organization || "" : f.organization,
    }));
  };

  const submit = async (status) => {
    // Drafts only need what the database requires; publishing needs every required field
    const missing = meta.fields.find(
      (f) => f.required && (status === "published" || ["title", "organization"].includes(f.name)) && !String(form[f.name] ?? "").trim()
    );
    if (missing) {
      toast.error(`${missing.label} is required`);
      return;
    }
    if (type === "article" && status === "published" && !form.content?.trim() && !form.applyUrl?.trim()) {
      toast.error("Write the article body or add an external link");
      return;
    }

    const payload = { type, status };
    meta.fields.forEach((f) => {
      if (form[f.name] !== undefined) payload[f.name] = form[f.name];
    });
    if (isAdmin) payload.featured = Boolean(form.featured);

    setSaving(status);
    try {
      const { data } = isEdit
        ? await axiosInstance.put(`/posts/${post._id}`, payload)
        : await axiosInstance.post("/posts", payload);
      toast.success(status === "draft" ? "Saved as draft" : data.message || "Published!");
      onSaved(data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={isEdit ? "Edit post" : "Create post"}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className="relative flex h-full w-full max-w-6xl flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className={`relative overflow-hidden bg-gradient-to-r ${meta.gradient} px-6 py-5 text-white transition-colors duration-500`}>
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur">
                    <meta.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-white/80">
                      {isEdit ? "Editing" : "Create new"}
                    </p>
                    <h2 className="text-xl font-bold">{isEdit ? form.title || meta.label : `Post a ${meta.label}`}</h2>
                  </div>
                </div>
                <button onClick={onClose} className="rounded-full p-2 transition hover:bg-white/20" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!isEdit && (
                <div className="relative mt-5 flex flex-wrap gap-2">
                  {TYPE_KEYS.map((t) => {
                    const M = POST_TYPES[t];
                    const active = t === type;
                    return (
                      <button
                        key={t}
                        onClick={() => switchType(t)}
                        className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                          active ? "text-gray-900" : "text-white/90 hover:bg-white/15"
                        }`}
                      >
                        {active && (
                          <motion.span layoutId="type-pill" className="absolute inset-0 rounded-full bg-white shadow" transition={{ type: "spring", damping: 25, stiffness: 300 }} />
                        )}
                        <M.icon className="relative h-4 w-4" />
                        <span className="relative">{M.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex min-h-0 flex-1">
              <form
                className="flex-1 overflow-y-auto px-6 py-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("published");
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={type}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 gap-4 md:grid-cols-2"
                  >
                    {meta.fields.map((f, i) => (
                      <motion.div
                        key={f.name}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.025 }}
                        className={f.span === 2 ? "md:col-span-2" : ""}
                      >
                        <Field field={f} value={form[f.name]} onChange={(v) => set(f.name, v)} />
                      </motion.div>
                    ))}

                    {isAdmin && (
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 md:col-span-2">
                        <input
                          type="checkbox"
                          checked={Boolean(form.featured)}
                          onChange={(e) => set("featured", e.target.checked)}
                          className="h-4 w-4 accent-amber-500"
                        />
                        <Star className="h-5 w-5 text-amber-500" fill="currentColor" />
                        <span className="text-sm">
                          <span className="font-semibold text-gray-800">Feature this post</span>
                          <span className="block text-gray-500">Pinned to the top with a Featured ribbon for every user</span>
                        </span>
                      </label>
                    )}
                  </motion.div>
                </AnimatePresence>
              </form>

              {/* Live preview */}
              <div className="hidden w-[380px] shrink-0 overflow-y-auto border-l border-gray-100 bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6 lg:block">
                <p className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <Eye className="h-4 w-4" /> Live preview
                </p>
                <PreviewCard type={type} form={form} />
                <p className="mt-4 text-xs leading-relaxed text-gray-500">
                  This is how your {meta.label.toLowerCase()} appears on the{" "}
                  <span className="font-semibold text-gray-700">{meta.plural}</span> page, tagged as posted on HireHut.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-white px-6 py-4">
              <p className="hidden text-xs text-gray-500 sm:block">
                <span className="text-rose-500">*</span> required to publish
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => submit("draft")}
                  disabled={Boolean(saving)}
                  className="flex items-center gap-2 rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                >
                  {saving === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save draft
                </button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => submit("published")}
                  disabled={Boolean(saving)}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 disabled:opacity-60"
                >
                  {saving === "published" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {isEdit && post.status === "published" ? "Save changes" : "Publish"}
                </motion.button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50/60 px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100";

function Field({ field, value, onChange }) {
  const id = `field-${field.name}`;
  const v = value ?? "";
  let control;

  if (field.type === "textarea") {
    control = <textarea id={id} rows={field.rows || 4} value={v} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y`} />;
  } else if (field.type === "select") {
    control = (
      <select id={id} value={v} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Select…</option>
        {field.options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  } else {
    control = (
      <input
        id={id}
        type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "url" ? "url" : "text"}
        min={field.type === "number" ? 0 : undefined}
        value={v}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {field.label} {field.required && <span className="text-rose-500">*</span>}
      </label>
      {control}
      {field.type === "tags" && <p className="mt-1 text-xs text-gray-400">Separate with commas</p>}
      {field.type === "url" && /logo|cover/i.test(field.name) && v && (
        <img src={v} alt="" className="mt-2 h-14 rounded-lg border border-gray-100 object-cover" onError={(e) => (e.currentTarget.style.display = "none")} onLoad={(e) => (e.currentTarget.style.display = "")} />
      )}
    </div>
  );
}

function PreviewCard({ type, form }) {
  const meta = POST_TYPES[type];
  const tags = useMemo(() => String(form.tags || "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 3), [form.tags]);
  const cover = ["course", "competition", "article"].includes(type) ? form.coverImage : null;

  const highlight = {
    job: formatLPA(Number(form.salaryMin) || 0, Number(form.salaryMax) || 0),
    internship: form.stipend ? `${formatINR(form.stipend)}/month` : "Unpaid",
    course: Number(form.price) > 0 ? formatINR(form.price) : "Free",
    competition: Number(form.prize) > 0 ? `${formatINR(form.prize)} prize` : "Glory & swag",
    article: `${form.readingTime || Math.max(1, Math.ceil(String(form.content || "").split(/\s+/).filter(Boolean).length / 200))} min read`,
  }[type];

  const sub = {
    job: [form.location || form.workMode || "Remote", form.employmentType].filter(Boolean).join(" · "),
    internship: [form.location || "Remote", form.workMode, form.duration].filter(Boolean).join(" · "),
    course: [form.level, form.duration && `${form.duration} hours`].filter(Boolean).join(" · "),
    competition: [form.category, form.level].filter(Boolean).join(" · "),
    article: "",
  }[type];

  return (
    <motion.div layout className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
      {form.featured && (
        <div className="flex items-center gap-1 bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white">
          <Star className="h-3 w-3" fill="currentColor" /> Featured
        </div>
      )}
      {cover ? (
        <img src={cover} alt="" className="h-36 w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
      ) : (
        ["course", "competition", "article"].includes(type) && (
          <div className={`flex h-36 items-center justify-center bg-gradient-to-br ${meta.gradient}`}>
            <meta.icon className="h-12 w-12 text-white/80" />
          </div>
        )
      )}
      <div className="space-y-3 p-5">
        <div className="flex gap-3">
          {["job", "internship"].includes(type) && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow">
              {form.logo ? <img src={form.logo} alt="" className="h-full w-full object-contain" /> : <meta.icon className="h-6 w-6 text-gray-400" />}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-bold text-gray-900">{form.title || `Your ${meta.label.toLowerCase()} title`}</h3>
            <p className="flex items-center gap-1.5 text-sm text-gray-600">
              {form.organization || meta.orgLabel}
              <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-2 py-0.5 text-[10px] font-bold text-white">
                <Sparkles className="h-2.5 w-2.5" /> HireHut
              </span>
            </p>
            {sub && (
              <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3 w-3" /> {sub}
              </p>
            )}
          </div>
        </div>

        {(form.description || type === "article") && (
          <p className="line-clamp-3 text-sm text-gray-600">{form.description || "Your summary appears here."}</p>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span key={t} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.soft}`}>
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-gray-100 pt-3">
          <div>
            <p className="font-bold text-gray-900">{highlight}</p>
            {form.deadline && (
              <p className="flex items-center gap-1 text-xs text-gray-500">
                <Calendar className="h-3 w-3" /> until {new Date(form.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </p>
            )}
          </div>
          <span className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-md">
            {type === "article" ? "Read" : type === "course" ? "Enroll" : type === "competition" ? "Register" : "Apply Now"}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
