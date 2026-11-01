import mongoose from "mongoose";
import Post, { POST_TYPES } from "../models/Post.js";
import User from "../models/User.js";
import { toPublicShape } from "../services/postedContent.js";

// Fields a recruiter/admin may set. Everything else (postedBy, clicks...) is server-owned.
const EDITABLE_FIELDS = [
  "type", "status", "title", "organization", "logo", "coverImage", "description",
  "tags", "category", "applyUrl", "deadline", "location", "workMode",
  "employmentType", "experience", "salaryMin", "salaryMax", "stipend", "openings",
  "duration", "level", "price", "language", "startDate", "endDate", "prize",
  "content", "readingTime",
];

const URL_FIELDS = ["logo", "coverImage", "applyUrl"];
// Blocks javascript:/data: URLs since these end up in href/src/window.open
const SAFE_URL = /^(https?:\/\/|mailto:)/i;

const pickPostFields = (body, isAdmin) => {
  const data = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] === undefined) continue;
    // Empty strings from optional numeric/date inputs mean "unset"
    data[key] = body[key] === "" && !["description", "logo", "coverImage", "applyUrl"].includes(key)
      ? undefined
      : body[key];
  }
  if (isAdmin && body.featured !== undefined) data.featured = Boolean(body.featured);

  if (typeof data.tags === "string") {
    data.tags = data.tags.split(",");
  }
  if (Array.isArray(data.tags)) {
    data.tags = data.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
  }
  return data;
};

const validatePost = (data) => {
  for (const key of URL_FIELDS) {
    if (data[key] && !SAFE_URL.test(data[key])) {
      return `${key} must start with http://, https:// or mailto:`;
    }
  }
  if (data.salaryMin != null && data.salaryMax != null && Number(data.salaryMin) > Number(data.salaryMax)) {
    return "Minimum salary can't be greater than maximum salary";
  }
  if (data.startDate && data.endDate && new Date(data.startDate) > new Date(data.endDate)) {
    return "Start date must be before end date";
  }
  if (data.type === "article" && !data.content?.trim() && !data.applyUrl) {
    return "An article needs content or an external link";
  }
  return null;
};

const isAdmin = (user) => user.role === "admin";

const canManage = (user, post) =>
  isAdmin(user) || String(post.postedBy?._id || post.postedBy) === String(user._id);

const sendError = (res, error, fallback) => {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, message: error.message });
  }
  console.error(fallback, error);
  return res.status(500).json({ success: false, message: fallback });
};

// GET /api/posts/manage?type=&status=&search=&scope=all
export const getManagedPosts = async (req, res) => {
  try {
    const { type, status, search, scope } = req.query;
    const filter = {};

    // Admins may see everyone's posts; recruiters only ever see their own
    if (!(isAdmin(req.user) && scope === "all")) filter.postedBy = req.user._id;
    if (POST_TYPES.includes(type)) filter.type = type;
    if (["published", "draft", "closed"].includes(status)) filter.status = status;
    if (search?.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: rx }, { organization: rx }, { tags: rx }];
    }

    const posts = await Post.find(filter)
      .select("-content")
      .populate("postedBy", "name email profilePicture role")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    res.json({ success: true, data: posts });
  } catch (error) {
    sendError(res, error, "Failed to load posts");
  }
};

// GET /api/posts/stats?scope=all
export const getPostStats = async (req, res) => {
  try {
    const match =
      isAdmin(req.user) && req.query.scope === "all" ? {} : { postedBy: req.user._id };

    // Bucket days in the viewer's timezone so "today" matches their calendar
    let tz = "UTC";
    try {
      if (req.query.tz) {
        new Intl.DateTimeFormat("en-CA", { timeZone: req.query.tz });
        tz = req.query.tz;
      }
    } catch {
      // unknown timezone: keep UTC
    }
    const dayKey = (d) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

    const DAYS = 14;
    const DAY_MS = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const since = new Date(now - DAYS * DAY_MS); // superset; trimmed by the day keys below

    const [byType, byStatus, totals, daily, top] = await Promise.all([
      Post.aggregate([{ $match: match }, { $group: { _id: "$type", count: { $sum: 1 }, clicks: { $sum: "$clicks" } } }]),
      Post.aggregate([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      Post.aggregate([{ $match: match }, { $group: { _id: null, posts: { $sum: 1 }, clicks: { $sum: "$clicks" } } }]),
      Post.aggregate([
        { $match: { ...match, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: tz } }, count: { $sum: 1 } } },
      ]),
      Post.find(match).select("title type clicks status").sort({ clicks: -1 }).limit(5).lean(),
    ]);

    // Fill missing days so the chart has a continuous x-axis
    const dailyMap = Object.fromEntries(daily.map((d) => [d._id, d.count]));
    const activity = Array.from({ length: DAYS }, (_, i) => {
      const key = dayKey(new Date(now - (DAYS - 1 - i) * DAY_MS));
      return { date: key, count: dailyMap[key] || 0 };
    });

    const stats = {
      totalPosts: totals[0]?.posts || 0,
      totalClicks: totals[0]?.clicks || 0,
      byType: Object.fromEntries(POST_TYPES.map((t) => {
        const row = byType.find((b) => b._id === t);
        return [t, { count: row?.count || 0, clicks: row?.clicks || 0 }];
      })),
      byStatus: Object.fromEntries(
        ["published", "draft", "closed"].map((s) => [s, byStatus.find((b) => b._id === s)?.count || 0])
      ),
      activity,
      topPosts: top,
    };

    if (isAdmin(req.user) && req.query.scope === "all") {
      const roles = await User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]);
      stats.users = Object.fromEntries(
        ["user", "recruiter", "admin"].map((r) => [
          r,
          // Accounts created before roles existed have no role field
          roles.filter((x) => (x._id || "user") === r).reduce((n, x) => n + x.count, 0),
        ])
      );
    }

    res.json({ success: true, data: stats });
  } catch (error) {
    sendError(res, error, "Failed to load stats");
  }
};

// GET /api/posts/:id  (public: published only, owners/admins see any status)
export const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("postedBy", "name profilePicture organization")
      .lean();

    if (!post || (post.status !== "published" && !(req.user && canManage(req.user, post)))) {
      return res.status(404).json({ success: false, message: "Post not found" });
    }

    res.json({ success: true, data: { ...post, public: toPublicShape(post) } });
  } catch (error) {
    sendError(res, error, "Failed to load post");
  }
};

export const createPost = async (req, res) => {
  try {
    const data = pickPostFields(req.body, isAdmin(req.user));
    // Articles are authored by a person; everything else defaults to the poster's company
    if (!data.organization?.trim()) {
      data.organization =
        data.type === "article" ? req.user.name : req.user.organization || req.user.name;
    }

    const error = validatePost(data);
    if (error) return res.status(400).json({ success: false, message: error });

    const post = await Post.create({ ...data, postedBy: req.user._id });
    res.status(201).json({ success: true, data: post, message: "Published successfully" });
  } catch (error) {
    sendError(res, error, "Failed to create post");
  }
};

export const updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (!canManage(req.user, post)) {
      return res.status(403).json({ success: false, message: "You can only edit your own posts" });
    }

    const data = pickPostFields(req.body, isAdmin(req.user));
    delete data.type; // a job can't turn into an article

    const error = validatePost({ ...post.toObject(), ...data });
    if (error) return res.status(400).json({ success: false, message: error });

    post.set(data);
    await post.save();
    res.json({ success: true, data: post, message: "Post updated" });
  } catch (error) {
    sendError(res, error, "Failed to update post");
  }
};

export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (!canManage(req.user, post)) {
      return res.status(403).json({ success: false, message: "You can only delete your own posts" });
    }

    await post.deleteOne();
    res.json({ success: true, message: "Post deleted" });
  } catch (error) {
    sendError(res, error, "Failed to delete post");
  }
};

// POST /api/posts/:id/click  (public, fired when a user opens/applies)
export const trackClick = async (req, res) => {
  try {
    await Post.updateOne({ _id: req.params.id, status: "published" }, { $inc: { clicks: 1 } });
    res.json({ success: true });
  } catch {
    res.json({ success: false });
  }
};

// ---------- Admin: user management ----------

export const getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role === "user") filter.role = { $in: ["user", null] };
    else if (["recruiter", "admin"].includes(role)) filter.role = role;
    if (search?.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }, { organization: rx }];
    }

    const users = await User.find(filter)
      .select("name email role organization profilePicture createdAt")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const counts = await Post.aggregate([
      { $match: { postedBy: { $in: users.map((u) => u._id) } } },
      { $group: { _id: "$postedBy", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    res.json({
      success: true,
      data: users.map((u) => ({ ...u, role: u.role || "user", postCount: countMap[String(u._id)] || 0 })),
    });
  } catch (error) {
    sendError(res, error, "Failed to load users");
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["user", "recruiter", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "You can't change your own role" });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true })
      .select("name email role organization profilePicture createdAt");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const label = { user: "a job seeker", recruiter: "a recruiter", admin: "an admin" }[role];
    res.json({ success: true, data: user, message: `${user.name} is now ${label}` });
  } catch (error) {
    sendError(res, error, "Failed to update role");
  }
};
