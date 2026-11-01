import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, animate } from "framer-motion";
import {
  Plus, Search, Rocket, FileText, MousePointerClick, Layers, Pencil, Trash2,
  ExternalLink, Eye, EyeOff, Star, Sparkles, Shield, Building2, Users, Globe,
  UserRound, Calendar, TrendingUp,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { getStoredUser } from "@/lib/auth";
import PostEditor from "../components/studio/PostEditor";
import UsersPanel from "../components/studio/UsersPanel";
import { ActivityChart, TypeBreakdown } from "../components/studio/StudioCharts";
import { POST_TYPES, TYPE_KEYS, STATUS_STYLES, formatINR, formatLPA } from "../components/studio/postTypes";

function CountUp({ value }) {
  const ref = useRef(null);
  const prev = useRef(0);
  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (v) => ref.current && (ref.current.textContent = Math.round(v).toLocaleString("en-IN")),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value]);
  return <span ref={ref}>0</span>;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, type: "spring", damping: 20 } }),
};

export default function Studio() {
  const [isOpen, setIsOpen] = useState(false);
  const user = useMemo(() => getStoredUser(), []);
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState("posts");
  const [scope, setScope] = useState(isAdmin ? "all" : "mine");
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState({ open: false, post: null, type: "job" });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const scopeParam = isAdmin && scope === "all" ? "all" : undefined;

  const loadStats = useCallback(() => {
    axiosInstance
      .get("/posts/stats", { params: { scope: scopeParam, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } })
      .then(({ data }) => setStats(data.data))
      .catch(() => {});
  }, [scopeParam]);

  const loadPosts = useCallback(() => {
    setLoading(true);
    axiosInstance
      .get("/posts/manage", { params: { scope: scopeParam, type: typeFilter || undefined, status: statusFilter || undefined, search: search || undefined } })
      .then(({ data }) => setPosts(data.data || []))
      .catch(() => toast.error("Couldn't load your posts"))
      .finally(() => setLoading(false));
  }, [scopeParam, typeFilter, statusFilter, search]);

  useEffect(loadStats, [loadStats]);
  useEffect(() => {
    const t = setTimeout(loadPosts, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [loadPosts, search]);

  const openCreate = (type = "job") => setEditor({ open: true, post: null, type });
  const openEdit = async (p) => {
    // The list omits article bodies; fetch the full post before editing
    try {
      const { data } = await axiosInstance.get(`/posts/${p._id}`);
      setEditor({ open: true, post: data.data, type: p.type });
    } catch {
      setEditor({ open: true, post: p, type: p.type });
    }
  };

  const onSaved = () => {
    setEditor((e) => ({ ...e, open: false }));
    loadPosts();
    loadStats();
  };

  const setStatus = async (p, status) => {
    setPosts((list) => list.map((x) => (x._id === p._id ? { ...x, status } : x)));
    try {
      await axiosInstance.put(`/posts/${p._id}`, { status });
      toast.success(status === "published" ? "Post is live" : status === "closed" ? "Post closed" : "Moved to drafts");
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update status");
      loadPosts();
    }
  };

  const deletePost = async (p) => {
    setConfirmDelete(null);
    setPosts((list) => list.filter((x) => x._id !== p._id));
    try {
      await axiosInstance.delete(`/posts/${p._id}`);
      toast.success("Post deleted");
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete");
      loadPosts();
    }
  };

  const firstName = user?.name?.split(" ")[0] || "there";
  const tiles = [
    { label: "Total posts", value: stats?.totalPosts || 0, icon: Layers, tint: "from-indigo-500 to-blue-500" },
    { label: "Live now", value: stats?.byStatus?.published || 0, icon: Rocket, tint: "from-emerald-500 to-teal-500" },
    { label: "Drafts", value: stats?.byStatus?.draft || 0, icon: FileText, tint: "from-amber-500 to-orange-500" },
    { label: "Apply & open clicks", value: stats?.totalClicks || 0, icon: MousePointerClick, tint: "from-pink-500 to-purple-500" },
  ];

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Toaster position="top-center" />
      <SideNav isOpen={isOpen} />

      <main className={`mt-[65px] w-full flex-1 overflow-x-hidden transition-all duration-300 ease-in-out ${isOpen ? "md:ml-60" : "md:ml-16"}`}>
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white">
          <motion.div
            className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
            animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-32 right-10 h-80 w-80 rounded-full bg-pink-300/20 blur-3xl"
            animate={{ x: [0, -50, 0], y: [0, -20, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "24px 24px" }} />

          <div className="relative mx-auto max-w-screen-2xl px-6 pb-20 pt-10 lg:px-16">
            <motion.div initial="hidden" animate="show" variants={fadeUp} className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {isAdmin ? <Shield className="h-3.5 w-3.5" /> : <Building2 className="h-3.5 w-3.5" />}
                  {isAdmin ? "Admin Console" : "Recruiter Studio"}
                  {user?.organization && <span className="text-white/70">· {user.organization}</span>}
                </span>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">
                  Hey {firstName}, let's find great talent{" "}
                  <motion.span className="inline-block" animate={{ rotate: [0, 14, -8, 14, 0] }} transition={{ duration: 1.6, delay: 0.6 }}>
                    ✨
                  </motion.span>
                </h1>
                <p className="mt-3 max-w-xl text-indigo-100">
                  Publish jobs, internships, courses, competitions and articles. They show up instantly for every HireHut member, right next to opportunities from around the web.
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => openCreate()}
                className="group flex items-center gap-2 self-start rounded-2xl bg-white px-6 py-3.5 font-bold text-indigo-700 shadow-2xl shadow-indigo-900/30 lg:self-auto"
              >
                <span className="rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 p-1 text-white transition group-hover:rotate-90">
                  <Plus className="h-4 w-4" />
                </span>
                Create a post
              </motion.button>
            </motion.div>

            {/* Quick create */}
            <div className="mt-8 flex flex-wrap gap-3">
              {TYPE_KEYS.map((t, i) => {
                const M = POST_TYPES[t];
                return (
                  <motion.button
                    key={t}
                    custom={i + 1}
                    initial="hidden"
                    animate="show"
                    variants={fadeUp}
                    whileHover={{ y: -3 }}
                    onClick={() => openCreate(t)}
                    className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/20"
                  >
                    <M.icon className="h-4 w-4" /> New {M.label.toLowerCase()}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-screen-2xl space-y-8 px-6 pb-16 lg:px-16">
          {/* Stat tiles overlap the hero */}
          <div className="-mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {tiles.map((s, i) => (
              <motion.div
                key={s.label}
                custom={i}
                initial="hidden"
                animate="show"
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/90 p-5 shadow-xl backdrop-blur-xl"
              >
                <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${s.tint} opacity-10`} />
                <div className={`inline-flex rounded-xl bg-gradient-to-br ${s.tint} p-2.5 text-white shadow-lg`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-3xl font-extrabold tabular-nums text-gray-900">
                  <CountUp value={s.value} />
                </p>
                <p className="text-sm text-gray-500">{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Admin scope + tabs */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-2xl bg-white p-1 shadow-md">
              {[
                ["posts", "Posts", Layers],
                ["insights", "Insights", TrendingUp],
                ...(isAdmin ? [["users", "Users", Users]] : []),
              ].map(([k, label, Icon]) => (
                <button key={k} onClick={() => setTab(k)} className={`relative flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition ${tab === k ? "text-white" : "text-gray-600 hover:text-gray-900"}`}>
                  {tab === k && <motion.span layoutId="studio-tab" className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 shadow-md" transition={{ type: "spring", damping: 25, stiffness: 300 }} />}
                  <Icon className="relative h-4 w-4" />
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>

            {isAdmin && tab !== "users" && (
              <div className="inline-flex items-center gap-1 rounded-2xl bg-white p-1 text-sm shadow-md">
                {[["all", "Entire platform", Globe], ["mine", "Only mine", UserRound]].map(([k, label, Icon]) => (
                  <button key={k} onClick={() => setScope(k)} className={`flex items-center gap-1.5 rounded-xl px-4 py-2 font-medium transition ${scope === k ? "bg-indigo-50 text-indigo-700" : "text-gray-500 hover:text-gray-800"}`}>
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {tab === "insights" && (
              <motion.div key="insights" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  <ActivityChart activity={stats?.activity} />
                  <TypeBreakdown byType={stats?.byType} />
                </div>
                <div className="grid gap-6 lg:grid-cols-3">
                  <div className="rounded-2xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-xl lg:col-span-2">
                    <h3 className="mb-4 font-bold text-gray-900">Top performing posts</h3>
                    {stats?.topPosts?.length ? (
                      <ol className="space-y-3">
                        {stats.topPosts.map((p, i) => {
                          const M = POST_TYPES[p.type];
                          return (
                            <li key={p._id} className="flex items-center gap-3">
                              <span className="w-6 text-center text-sm font-bold text-gray-400">{i + 1}</span>
                              <span className={`rounded-lg bg-gradient-to-br ${M.gradient} p-1.5 text-white`}>
                                <M.icon className="h-4 w-4" />
                              </span>
                              <span className="flex-1 truncate font-medium text-gray-800">{p.title}</span>
                              <span className="text-sm tabular-nums text-gray-600">
                                <span className="font-semibold text-gray-900">{p.clicks}</span> clicks
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="text-sm text-gray-500">Clicks show up here once members start applying.</p>
                    )}
                  </div>
                  {isAdmin && stats?.users ? (
                    <div className="rounded-2xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-xl">
                      <h3 className="mb-4 font-bold text-gray-900">Community</h3>
                      {[["user", "Job seekers", UserRound], ["recruiter", "Recruiters", Building2], ["admin", "Admins", Shield]].map(([k, label, Icon]) => (
                        <div key={k} className="flex items-center justify-between border-b border-gray-50 py-2.5 last:border-0">
                          <span className="flex items-center gap-2 text-gray-600"><Icon className="h-4 w-4 text-gray-400" /> {label}</span>
                          <span className="text-lg font-bold tabular-nums text-gray-900"><CountUp value={stats.users[k]} /></span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-lg">
                      <Sparkles className="h-6 w-6" />
                      <h3 className="mt-3 font-bold">Tip: get more clicks</h3>
                      <p className="mt-2 text-sm text-indigo-100">Posts with a logo, salary range and 3+ skill tags get noticeably more attention from job seekers.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {tab === "users" && isAdmin && (
              <motion.div key="users" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
                <UsersPanel currentUserId={user?._id} onRoleChanged={loadStats} />
              </motion.div>
            )}

            {tab === "posts" && (
              <motion.div key="posts" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-5">
                {/* Filters: one row */}
                <div className="flex flex-col gap-3 rounded-2xl bg-white/80 p-3 shadow-md backdrop-blur lg:flex-row lg:items-center">
                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {["", ...TYPE_KEYS].map((t) => {
                      const M = POST_TYPES[t];
                      const count = t ? stats?.byType?.[t]?.count : stats?.totalPosts;
                      return (
                        <button key={t || "all"} onClick={() => setTypeFilter(t)} className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${typeFilter === t ? "text-indigo-700" : "text-gray-500 hover:text-gray-800"}`}>
                          {typeFilter === t && <motion.span layoutId="type-filter" className="absolute inset-0 rounded-xl bg-indigo-50 ring-1 ring-indigo-200" />}
                          {M && <M.icon className="relative h-4 w-4" />}
                          <span className="relative">{M ? M.plural : "All"}</span>
                          {count > 0 && <span className="relative rounded-full bg-gray-100 px-1.5 text-xs text-gray-600">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-200">
                    <option value="">Any status</option>
                    <option value="published">Live</option>
                    <option value="draft">Drafts</option>
                    <option value="closed">Closed</option>
                  </select>
                  <div className="flex items-center rounded-xl bg-gray-50 px-3 py-2 lg:w-64">
                    <Search className="mr-2 h-4 w-4 text-gray-400" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your posts…" className="flex-1 bg-transparent text-sm outline-none" />
                  </div>
                </div>

                {loading ? (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-56 animate-pulse rounded-2xl bg-white/70 shadow" />
                    ))}
                  </div>
                ) : posts.length === 0 ? (
                  <EmptyState filtered={Boolean(typeFilter || statusFilter || search)} onCreate={() => openCreate(typeFilter || "job")} />
                ) : (
                  <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    <AnimatePresence>
                      {posts.map((p, i) => (
                        <PostCard
                          key={p._id}
                          post={p}
                          index={i}
                          showOwner={isAdmin && scope === "all"}
                          onEdit={() => openEdit(p)}
                          onDelete={() => setConfirmDelete(p)}
                          onStatus={(s) => setStatus(p, s)}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <PostEditor
        open={editor.open}
        post={editor.post}
        initialType={editor.type}
        user={user}
        onClose={() => setEditor((e) => ({ ...e, open: false }))}
        onSaved={onSaved}
      />

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirmDelete(null)}>
            <motion.div role="alertdialog" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 inline-flex rounded-xl bg-rose-100 p-3 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Delete this post?</h3>
              <p className="mt-1 text-sm text-gray-600">
                <span className="font-semibold">"{confirmDelete.title}"</span> will be removed for everyone. This can't be undone.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setConfirmDelete(null)} className="rounded-xl border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={() => deletePost(confirmDelete)} className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-rose-700">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PostCard({ post: p, index, showOwner, onEdit, onDelete, onStatus }) {
  const M = POST_TYPES[p.type];
  const expired = p.deadline && new Date(p.deadline) < new Date(new Date().toDateString());
  const highlight = {
    job: formatLPA(p.salaryMin, p.salaryMax),
    internship: p.stipend ? `${formatINR(p.stipend)}/mo` : "Unpaid",
    course: p.price ? formatINR(p.price) : "Free",
    competition: p.prize ? `${formatINR(p.prize)} prize` : "No cash prize",
    article: `${p.readingTime || "—"} min read`,
  }[p.type];
  const viewUrl = p.type === "article" && !p.applyUrl ? `/articles/post/${p._id}` : M.page;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(index, 12) * 0.04 } }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-lg backdrop-blur-xl transition-shadow hover:shadow-2xl"
    >
      <div className={`h-1.5 bg-gradient-to-r ${M.gradient}`} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow">
            {p.logo || p.coverImage ? (
              <img src={p.logo || p.coverImage} alt="" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
            ) : (
              <M.icon className="h-6 w-6 text-gray-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${M.soft}`}>{M.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLES[p.status]}`}>{p.status === "published" ? "Live" : p.status}</span>
              {expired && p.status === "published" && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700">Expired</span>}
              {p.featured && <Star className="h-3.5 w-3.5 text-amber-500" fill="currentColor" aria-label="Featured" />}
            </div>
            <h3 className="line-clamp-2 font-bold leading-snug text-gray-900">{p.title}</h3>
            <p className="truncate text-sm text-gray-500">{p.organization}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          <span className="font-semibold text-gray-800">{highlight}</span>
          {p.deadline && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" /> {new Date(p.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </span>
          )}
          <span className="flex items-center gap-1">
            <MousePointerClick className="h-3 w-3" /> {p.clicks} clicks
          </span>
        </div>

        {showOwner && p.postedBy && (
          <p className="text-xs text-gray-400">
            by <span className="font-medium text-gray-600">{p.postedBy.name}</span> · {p.postedBy.role}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3">
          <span className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          <div className="flex items-center gap-1">
            {p.status === "published" && (
              <Link to={viewUrl} title="View on site" className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-indigo-600">
                <ExternalLink className="h-4 w-4" />
              </Link>
            )}
            <button
              onClick={() => onStatus(p.status === "published" ? "closed" : "published")}
              title={p.status === "published" ? "Close (hide from users)" : "Publish"}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-emerald-600"
            >
              {p.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button onClick={onEdit} title="Edit" className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-indigo-600">
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={onDelete} title="Delete" className="rounded-lg p-2 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function EmptyState({ filtered, onCreate }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 px-6 py-16 text-center">
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="mx-auto mb-5 inline-flex rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-5 text-white shadow-xl shadow-indigo-500/30">
        <Rocket className="h-8 w-8" />
      </motion.div>
      <h3 className="text-xl font-bold text-gray-900">{filtered ? "Nothing matches those filters" : "Your studio is ready for its first post"}</h3>
      <p className="mx-auto mt-2 max-w-md text-gray-500">
        {filtered ? "Try a different type, status or search term." : "Publish an opportunity and it appears instantly on HireHut for every job seeker."}
      </p>
      {!filtered && (
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} onClick={onCreate} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/30">
          <Plus className="h-4 w-4" /> Create your first post
        </motion.button>
      )}
    </motion.div>
  );
}
