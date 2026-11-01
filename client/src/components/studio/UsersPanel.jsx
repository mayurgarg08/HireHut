import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Shield, Building2, UserRound, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "@/api/axios";

const ROLES = {
  user: { label: "Job Seeker", icon: UserRound, style: "bg-gray-100 text-gray-700" },
  recruiter: { label: "Recruiter", icon: Building2, style: "bg-indigo-100 text-indigo-700" },
  admin: { label: "Admin", icon: Shield, style: "bg-purple-100 text-purple-700" },
};

export default function UsersPanel({ currentUserId, onRoleChanged }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      axiosInstance
        .get("/posts/admin/users", { params: { role: role || undefined, search: search || undefined } })
        .then(({ data }) => setUsers(data.data || []))
        .catch(() => toast.error("Couldn't load users"))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [role, search]);

  const changeRole = async (u, next) => {
    if (next === u.role) return;
    setUpdating(u._id);
    try {
      const { data } = await axiosInstance.patch(`/posts/admin/users/${u._id}/role`, { role: next });
      setUsers((list) => list.map((x) => (x._id === u._id ? { ...x, role: next } : x)));
      toast.success(data.message);
      onRoleChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update role");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-xl">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {[["", "Everyone"], ...Object.entries(ROLES).map(([k, v]) => [k, v.label])].map(([k, label]) => (
            <button
              key={k || "all"}
              onClick={() => setRole(k)}
              className={`relative rounded-full px-4 py-1.5 text-sm font-semibold transition ${role === k ? "text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {role === k && <motion.span layoutId="role-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600" />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center rounded-xl bg-gray-50 px-3 py-2 md:w-72">
          <Search className="mr-2 h-4 w-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, company…" className="flex-1 bg-transparent text-sm outline-none" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      ) : users.length === 0 ? (
        <p className="py-12 text-center text-gray-500">No users match.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          <AnimatePresence initial={false}>
            {users.map((u, i) => {
              const R = ROLES[u.role] || ROLES.user;
              const self = u._id === currentUserId;
              return (
                <motion.div
                  key={u._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 15) * 0.02 }}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <img
                      src={u.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=4F46E5&color=fff`}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-white shadow"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">
                        {u.name} {self && <span className="text-xs font-normal text-gray-400">(you)</span>}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {u.email}
                        {u.organization && ` · ${u.organization}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm tabular-nums text-gray-500 sm:w-20 sm:text-right">{u.postCount} posts</span>
                  <div className="flex items-center gap-2 sm:w-48 sm:justify-end">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${R.style}`}>
                      <R.icon className="h-3 w-3" /> {R.label}
                    </span>
                    {updating === u._id ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                    ) : (
                      <select
                        aria-label={`Change role for ${u.name}`}
                        disabled={self}
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-40"
                      >
                        {Object.entries(ROLES).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
