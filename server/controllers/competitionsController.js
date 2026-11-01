import axios from "axios";
import { getPostedContent } from "../services/postedContent.js";
import { competitionSources } from "../services/sources/competitions.js";
import { cached, collect, dedupe, hours } from "../services/sources/cache.js";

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
    // CLIST appends "[tag, tag]" to some titles; tags are shown separately
    title: (contest.event || contest.name || contest.title || "Untitled Event").replace(/\s*\[[^\]]*\]$/, ""),
    start: contest.start,
    end: contest.end,
    duration: contest.duration,
    platform,
    url: contest.href || contest.url,
    logo: findLogo(platform) || null,
    tags: (contest.tags || []).slice(0, 5),
    source: "CLIST",
  };
};

// CLIST (official API) aggregates contests from LeetCode, CodeChef, AtCoder, HackerEarth and 100+ more
const clist = async () => {
  const { CLIST_USERNAME: username, CLIST_API_KEY: apiKey } = process.env;
  if (!username || !apiKey) return [];

  const response = await axios.get("https://clist.by/api/v2/contest/", {
    params: {
      format: "json",
      username,
      api_key: apiKey,
      limit: 200,
      order_by: "start",
      end__gt: new Date().toISOString(),
    },
    timeout: 15000,
  });
  return (response.data.objects || []).map(normalizeClistContest);
};

// GET /api/competitions?type=upcoming|past|all&platform=
export const getCompetitions = async (req, res) => {
  const { type = "upcoming", platform = "all" } = req.query;

  const [posted, contests] = await Promise.all([
    getPostedContent("competition"),
    collect([cached("clist:contests", hours(1), clist), ...competitionSources()]),
  ]);

  // CLIST also lists Codeforces rounds; keep one copy of each
  const external = applyFilters(dedupe(contests, (c) => c.title), { type, platform });
  res.json({ count: posted.length + external.length, data: [...posted, ...external] });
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
      (c) => !c.end || new Date(c.end).getTime() >= now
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
