import Post from "../models/Post.js";

// Posts created by recruiters/admins are converted into the same shape the
// external APIs return, so the existing pages render them without special
// cases. Every item carries `isPosted: true` and `postId` so the UI can badge
// them and track clicks.

const toUnixSeconds = (date) => Math.floor(new Date(date).getTime() / 1000);

const adapters = {
  // Himalayas jobs API shape
  job: (p) => ({
    guid: `hh-${p._id}`,
    id: `hh-${p._id}`,
    title: p.title,
    excerpt: p.description?.slice(0, 200),
    companyName: p.organization,
    companyLogo: p.logo,
    employmentType: p.employmentType || "Full Time",
    minSalary: p.salaryMin,
    maxSalary: p.salaryMax,
    currency: "INR",
    seniority: p.experience ? [p.experience] : [],
    experience: p.experience,
    locationRestrictions: [p.location || p.workMode || "Remote"],
    workMode: p.workMode,
    categories: p.tags,
    category: p.category,
    description: p.description,
    pubDate: toUnixSeconds(p.createdAt),
    expiryDate: p.deadline,
    applicationLink: p.applyUrl,
    openings: p.openings,
    clicks: p.clicks,
    featured: p.featured,
  }),

  // Already-normalized internship shape (see internshipsController)
  internship: (p) => ({
    id: `hh-${p._id}`,
    company: p.organization,
    role: p.title,
    location: p.location || "Remote",
    type: p.workMode || "Remote",
    duration: p.duration || "Not specified",
    stipend: p.stipend || 0,
    tags: p.tags,
    category: p.category || "General",
    featured: p.featured,
    logo:
      p.logo ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(p.organization)}&background=4F46E5&color=fff`,
    applicants: p.clicks,
    openings: p.openings || 1,
    description: p.description,
    applyUrl: p.applyUrl || "#",
    postedDate: p.createdAt,
  }),

  // Udemy coupons API shape
  course: (p) => ({
    id: `hh-${p._id}`,
    title: p.title,
    platform: p.organization,
    provider: p.organization,
    pic: p.coverImage,
    logo: p.logo,
    category: p.category || "General",
    language: p.language || "English",
    savedtime: p.createdAt,
    duration: parseFloat(p.duration) || p.duration,
    level: p.level,
    price: p.price || 0,
    coupon: p.applyUrl,
    link: p.applyUrl,
    tags: p.tags,
    description: p.description,
    featured: p.featured,
  }),

  // Normalized CLIST contest shape (see competitionsController)
  competition: (p) => {
    const start = p.startDate || p.createdAt;
    const end = p.endDate || p.deadline;
    return {
      id: `hh-${p._id}`,
      title: p.title,
      start,
      end,
      deadline: p.deadline,
      duration: end ? Math.max(0, (new Date(end) - new Date(start)) / 1000) : undefined,
      platform: p.organization,
      url: p.applyUrl,
      logo: p.logo,
      coverImage: p.coverImage,
      tags: p.tags,
      prize: p.prize || 0,
      level: p.level,
      category: p.category,
      description: p.description,
      featured: p.featured,
    };
  },

  // Normalized dev.to article shape (see articlesController)
  article: (p) => ({
    id: `hh-${p._id}`,
    title: p.title,
    description: p.description,
    // Articles written on HireHut are read in-app
    url: p.applyUrl || `/articles/post/${p._id}`,
    coverImage: p.coverImage,
    readingTime: p.readingTime || Math.max(1, Math.ceil((p.wordCount || 0) / 200)),
    author: {
      name: p.organization,
      username: p.postedBy?.name || "",
      profileImage: p.logo || p.postedBy?.profilePicture || "",
    },
    tags: p.tags,
    publishedAt: p.createdAt,
    featured: p.featured,
  }),
};

export const toPublicShape = (post) => ({
  ...adapters[post.type](post),
  isPosted: true,
  postId: String(post._id),
});

// Published, non-expired posts of a type, featured first, newest first.
// Never throws: external content must still load if this fails.
export const getPostedContent = async (type) => {
  try {
    const now = new Date();
    const posts = await Post.find({
      type,
      status: "published",
      $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }],
    })
      .select("-content")
      .populate("postedBy", "name profilePicture")
      .sort({ featured: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return posts.map(toPublicShape);
  } catch (error) {
    console.error(`Failed to load posted ${type}s:`, error.message);
    return [];
  }
};
