import axios from "axios";
import { cached, hours } from "./cache.js";
import { snippet } from "./text.js";

// Competition shape (matches the CLIST-normalized objects the client already reads):
// { id, title, start, end, duration, platform, url, logo, tags, prize, prizeText, participants, source }

const http = axios.create({ timeout: 15000 });

// ---------- Codeforces (official API, no key) ----------
const codeforces = async () => {
  const { data } = await http.get("https://codeforces.com/api/contest.list", { params: { gym: false } });
  return (data.result || [])
    .filter((c) => c.phase === "BEFORE" || c.phase === "CODING")
    .map((c) => ({
      id: `codeforces-${c.id}`,
      title: c.name,
      start: new Date(c.startTimeSeconds * 1000).toISOString(),
      end: new Date((c.startTimeSeconds + c.durationSeconds) * 1000).toISOString(),
      duration: c.durationSeconds,
      platform: "Codeforces",
      url: `https://codeforces.com/contests/${c.id}`,
      logo: "https://codeforces.org/s/0/favicon-96x96.png",
      tags: ["Competitive Programming", c.type].filter(Boolean),
      source: "Codeforces",
    }));
};

// ---------- Kaggle (official API, free key from kaggle.com/settings) ----------
const kaggle = async () => {
  const { KAGGLE_USERNAME: user, KAGGLE_KEY: key } = process.env;
  if (!user || !key) return [];

  const { data } = await http.get("https://www.kaggle.com/api/v1/competitions/list", {
    params: { sortBy: "latestDeadline", page: 1 },
    auth: { username: user, password: key },
  });

  const list = Array.isArray(data) ? data : data.competitions || [];
  return list
    .filter((c) => !c.deadline || new Date(c.deadline) > new Date())
    .map((c) => {
      const slug = String(c.ref || c.id).split("/").filter(Boolean).pop();
      const reward = String(c.reward || "");
      const usd = Number(reward.replace(/[^0-9.]/g, "")) || 0;
      return {
        id: `kaggle-${c.id || slug}`,
        title: c.title,
        start: c.enabledDate,
        end: c.deadline,
        duration: c.enabledDate && c.deadline ? (new Date(c.deadline) - new Date(c.enabledDate)) / 1000 : undefined,
        platform: c.organizationName ? `Kaggle · ${c.organizationName}` : "Kaggle",
        url: c.url?.startsWith("http") ? c.url : `https://www.kaggle.com/competitions/${slug}`,
        logo: "https://www.kaggle.com/static/images/favicon.ico",
        tags: ["AI/ML", c.category, ...(c.tags || []).map((t) => t.name || t)].filter(Boolean).slice(0, 4),
        prizeText: usd ? `$${usd.toLocaleString("en-US")} prize` : reward || null,
        participants: c.teamCount || null,
        description: snippet(c.description, 200),
        source: "Kaggle",
      };
    });
};

export const competitionSources = () => [
  cached("codeforces:contests", hours(6), codeforces),
  cached("kaggle:competitions", hours(12), kaggle),
];
