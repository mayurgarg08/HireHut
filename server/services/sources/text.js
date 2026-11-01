// Small formatting helpers shared by the source adapters

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

export const stripHtml = (html = "") =>
  String(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();

// Keep cached payloads small: descriptions are only used for card snippets
export const snippet = (html, max = 400) => {
  const text = stripHtml(html);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
};

export const toUnix = (date) => {
  const ms = typeof date === "number" ? (date < 1e12 ? date * 1000 : date) : Date.parse(date);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : Math.floor(Date.now() / 1000);
};

const SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£", CAD: "C$", AUD: "A$" };

const compact = (n) => {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n % 1e6 ? 1 : 0)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(Math.round(n));
};

// "₹6–10 LPA" for Indian annual salaries, "$90k–120k/yr" style otherwise
export const salaryText = (min, max, currency = "INR", period = "YEAR") => {
  min = Number(min) || 0;
  max = Number(max) || 0;
  if (!min && !max) return null;
  const cur = (currency || "INR").toUpperCase();

  if (cur === "INR" && /YEAR/i.test(period)) {
    const lpa = (v) => (v / 100000).toFixed(v % 100000 ? 1 : 0);
    return min && max && min !== max ? `₹${lpa(min)}–${lpa(max)} LPA` : `₹${lpa(max || min)} LPA`;
  }

  const sym = SYMBOLS[cur] || `${cur} `;
  const unit = { YEAR: "/yr", MONTH: "/mo", WEEK: "/wk", DAY: "/day", HOUR: "/hr" }[String(period).toUpperCase()] || "";
  const range = min && max && min !== max ? `${sym}${compact(min)}–${compact(max)}` : `${sym}${compact(max || min)}`;
  return `${range}${unit}`;
};

export const avatarFor = (name) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "Company")}&background=4F46E5&color=fff&size=128`;

const REMOTE = /remote|anywhere|worldwide/i;
export const workModeOf = (location, isRemote) => (isRemote || REMOTE.test(location || "") ? "Remote" : "In-office");
