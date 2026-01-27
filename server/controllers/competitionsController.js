import axios from "axios";

let cache = {
  data: null,
  timestamp: 0,
};
const CACHE_DURATION = parseInt(process.env.CACHE_TTL_MS || "900000", 10); // 15 min

// Platform logo mappings
const PLATFORM_LOGOS = {
  LeetCode:
    "https://assets.leetcode.com/static_assets/public/webpack_bundles/images/logo-dark.e99485d9b.svg",
  CodeChef: "https://cdn.codechef.com/images/cc-logo.svg",
  CodeForces: "https://codeforces.org/s/0/favicon-16x16.png",
  HackerRank:
    "https://www.hackerrank.com/wp-content/uploads/2018/08/hackerrank_logo.png",
  HackerEarth:
    "https://static-fastly.hackerearth.com/static/hackerearth/images/logo/HE_logo.png",
  AtCoder: "https://img.atcoder.jp/assets/atcoder.png",
  TopCoder:
    "https://www.topcoder.com/wp-content/uploads/2019/02/Topcoder_logo.png",
  GeeksforGeeks:
    "https://media.geeksforgeeks.org/wp-content/cdn-uploads/20190710102234/download3.png",
  // Add more as needed
};

const findLogo = (platform) => {
  const normalized = platform.toLowerCase();
  for (const [key, logo] of Object.entries(PLATFORM_LOGOS)) {
    if (normalized.includes(key.toLowerCase())) {
      return logo;
    }
  }
  return null;
};

const normalizeClistContest = (contest) => {
  const platform = contest.resource?.name || contest.host || "Unknown Platform";
  return {
    id: String(contest.id),
    title: contest.event || contest.name || contest.title || "Untitled Event",
    start: contest.start,
    end: contest.end,
    duration: contest.duration,
    platform,
    url: contest.href || contest.url,
    logo: findLogo(platform) || null,
    tags: (contest.tags || []).slice(0, 5),
    raw: contest,
  };
};

// Simple mock fallback used when CLIST is unavailable or returns an error
const MOCK_CONTESTS = [
  {
    id: "mock-1",
    title: "CodeFest - Mock Coding Challenge",
    start: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    end: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
    duration: 7200,
    platform: "MockPlatform",
    url: "https://example.com/codefest",
    tags: ["DSA", "Algorithms"],
    raw: {},
  },
  {
    id: "mock-2",
    title: "Hackathon Mockup 2025",
    start: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    end: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 172800,
    platform: "MockPlatform",
    url: "https://example.com/hackathon",
    tags: ["AI/ML", "Web"],
    raw: {},
  },
];

export const getCompetitions = async (req, res) => {
  const CLIST_USERNAME = process.env.CLIST_USERNAME;
  const CLIST_API_KEY = process.env.CLIST_API_KEY;

  try {
    const { type = "upcoming", platform = "all", limit = 200 } = req.query;

    const now = Date.now();
    if (cache.data && now - cache.timestamp < CACHE_DURATION) {
      const filtered = applyFilters(cache.data, { type, platform });
      return res.json({
        source: "cache",
        count: filtered.length,
        data: filtered,
      });
    }

    // If CLIST credentials are not provided, return mock data (avoid 500)
    if (!CLIST_USERNAME || !CLIST_API_KEY) {
      console.warn(
        "CLIST credentials missing. Serving competitions from MOCK."
      );
      cache = { data: MOCK_CONTESTS, timestamp: Date.now() };
      const filtered = applyFilters(MOCK_CONTESTS, { type, platform });
      return res.json({
        source: "mock",
        count: filtered.length,
        data: filtered,
      });
    }

    // Try fetching from CLIST API
    const response = await axios.get(
      `https://clist.by/api/v2/contest/?format=json`,
      {
        params: {
          username: CLIST_USERNAME,
          api_key: CLIST_API_KEY,
          limit,
          order_by: "start",
          ...(type === "upcoming" && { start__gte: new Date().toISOString() }),
          ...(type === "past" && { end__lte: new Date().toISOString() }),
        },
        timeout: 10000,
      }
    );

    const contests = (response.data.objects || []).map(normalizeClistContest);

    // update cache
    cache = {
      data: contests,
      timestamp: Date.now(),
    };

    const finalData = applyFilters(contests, { type, platform });
    return res.json({
      source: "live",
      count: finalData.length,
      data: finalData,
    });
  } catch (error) {
    // Log full error for debugging
    console.error(
      "❌ CLIST Fetch Error:",
      error?.response?.status,
      error?.message || error
    );

    // If API returned a response (401/429 etc.), log and fall back to mock instead of propagating 500
    if (error?.response) {
      console.warn(
        `CLIST responded with status ${error.response.status}. Serving MOCK data as fallback.`
      );
    } else {
      console.warn(
        "Network error when contacting CLIST. Serving MOCK data as fallback."
      );
    }

    // serve mock fallback and cache it to reduce repeated failures
    cache = { data: MOCK_CONTESTS, timestamp: Date.now() };
    const { type = "upcoming", platform = "all" } = req.query || {};
    const filtered = applyFilters(MOCK_CONTESTS, { type, platform });

    return res.json({
      source: "mock",
      count: filtered.length,
      data: filtered,
    });
  }
};

const applyFilters = (list, { type, platform }) => {
  let filtered = [...list];
  const now = Date.now();

  // Platform filter
  if (platform && platform !== "all") {
    filtered = filtered.filter((c) =>
      (c.platform || "").toLowerCase().includes(platform.toLowerCase())
    );
  }

  // Type filter
  if (type === "upcoming") {
    filtered = filtered.filter(
      (c) => !c.start || new Date(c.start).getTime() >= now
    );
  } else if (type === "past") {
    filtered = filtered.filter(
      (c) => c.start && new Date(c.start).getTime() < now
    );
  }

  return filtered.sort(
    (a, b) =>
      new Date(a.start || 0).getTime() - new Date(b.start || 0).getTime()
  );
};
