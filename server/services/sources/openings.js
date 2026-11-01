import axios from "axios";
import { createHash } from "crypto";
import { cached, hours } from "./cache.js";
import { snippet, stripHtml, toUnix, salaryText, avatarFor, workModeOf } from "./text.js";

// Every source maps its postings to this common "opening" record:
// { id, title, company, logo, location, isRemote, employmentType, minSalary, maxSalary,
//   currency, salaryPeriod, tags, category, description, postedAt, applyUrl, source, region }

const http = axios.create({ timeout: 15000, headers: { "User-Agent": "HireHut/1.0 (+https://mayur-hirehut.netlify.app)" } });

const rapidApiKey = () => process.env.RAPIDAPI_KEY || process.env.REACT_APP_RAPIDAPI_KEY;
const isIndia = (text) => /india|bengaluru|bangalore|mumbai|delhi|hyderabad|pune|chennai|kolkata|noida|gurgaon|gurugram/i.test(text || "");

// Thrown when a source has no key configured; the cache treats it as "no data", not as a result
const skip = (source, reason) => {
  const err = new Error(`${source} disabled: ${reason}`);
  err.disabled = true;
  throw err;
};

const SALARY_PERIOD = { Y: "YEAR", M: "MONTH", W: "WEEK", D: "DAY", H: "HOUR" };

// ---------- Careerjet (free publisher API, Indian jobs & internships) ----------
// Free key: https://www.careerjet.co.in/partners/register/as-publisher  -> CAREERJET_API_KEY
// Careerjet asks for the end user's IP and user agent with each search.
const careerjet = async ({ keywords = "", contractType, pageSize = 100 } = {}, visitor = {}) => {
  const key = process.env.CAREERJET_API_KEY;
  if (!key) return skip("Careerjet", "set CAREERJET_API_KEY");

  const { data } = await http.get("https://search.api.careerjet.net/v4/query", {
    auth: { username: key, password: "" },
    params: {
      locale_code: "en_IN",
      keywords,
      sort: "date",
      page_size: pageSize,
      fragment_size: 300,
      user_ip: visitor.ip || "127.0.0.1",
      user_agent: visitor.userAgent || "Mozilla/5.0",
      ...(contractType && { contract_type: contractType }),
    },
  });
  if (data.type && data.type !== "JOBS") throw new Error(data.error || data.message || `Careerjet returned ${data.type}`);

  return (data.jobs || []).map((j) => {
    const location = j.locations || "India";
    return {
      id: `careerjet-${createHash("md5").update(j.url || j.title).digest("hex").slice(0, 16)}`,
      title: stripHtml(j.title),
      company: j.company || "Company not disclosed",
      logo: null,
      location,
      isRemote: /remote|work from home|wfh/i.test(`${j.title} ${location}`),
      employmentType: contractType === "i" ? "Internship" : "Full Time",
      minSalary: j.salary_min || null,
      maxSalary: j.salary_max || null,
      currency: j.salary_currency_code || "INR",
      salaryPeriod: SALARY_PERIOD[j.salary_type] || "YEAR",
      tags: [],
      category: "",
      description: snippet(j.description),
      postedAt: toUnix(j.date),
      applyUrl: j.url,
      source: "Careerjet",
      region: "India",
    };
  });
};

// ---------- Jooble (free API key on request, Indian jobs & internships) ----------
// Request a key: https://in.jooble.org/api/about  -> JOOBLE_API_KEY
// Keys are issued per country site, so an Indian key only works on in.jooble.org
const jooble = async ({ keywords = "", location = "India" } = {}) => {
  const key = process.env.JOOBLE_API_KEY;
  if (!key) return skip("Jooble", "set JOOBLE_API_KEY");

  const host = process.env.JOOBLE_HOST || "in.jooble.org";
  const { data } = await http.post(`https://${host}/api/${key}`, { keywords, location, page: 1, ResultOnPage: 50 });

  return (data.jobs || []).map((j) => ({
    id: `jooble-${j.id}`,
    title: stripHtml(j.title),
    company: j.company || "Company not disclosed",
    logo: null,
    location: j.location || location,
    isRemote: /remote|work from home|wfh/i.test(`${j.title} ${j.location} ${j.type}`),
    employmentType: /intern/i.test(`${j.type} ${j.title}`) ? "Internship" : j.type || "Full Time",
    minSalary: null,
    maxSalary: null,
    salaryLabel: j.salary || null, // free text, e.g. "₹25,000 per month"
    currency: "INR",
    tags: [],
    category: "",
    description: snippet(j.snippet),
    postedAt: toUnix(j.updated),
    applyUrl: j.link,
    source: j.source ? `Jooble · ${j.source}` : "Jooble",
    // Every search below is scoped to India; town names (e.g. Secunderabad) won't all match a city list
    region: "India",
  }));
};

const INDIAN_CITIES = ["Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune"];
const FIELDS = ["software developer", "marketing", "sales", "finance"];

// Runs several Jooble searches one after another (no request bursts) as one cached batch.
// A failing search is skipped; the batch only fails if every search fails.
const joobleBatch = async (searches) => {
  const results = [];
  let lastError;
  for (const search of searches) {
    try {
      results.push(...(await jooble(search)));
    } catch (err) {
      if (err.disabled) throw err;
      lastError = err;
      console.error(`❌ Jooble "${search.keywords}" in ${search.location}: ${err.response?.status || ""} ${err.message}`);
    }
  }
  if (!results.length && lastError) throw lastError;
  return results;
};

const JOOBLE_JOB_SEARCHES = [
  { keywords: "", location: "India" },
  ...INDIAN_CITIES.map((city) => ({ keywords: "", location: city })),
  ...FIELDS.map((field) => ({ keywords: field, location: "India" })),
];

const JOOBLE_INTERNSHIP_SEARCHES = [
  { keywords: "internship", location: "India" },
  ...INDIAN_CITIES.map((city) => ({ keywords: "internship", location: city })),
];

// ---------- JSearch (official API over Google for Jobs: LinkedIn, Indeed, Glassdoor…) ----------
// Subscribe (free plan) at https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch, same RAPIDAPI_KEY
const jsearch = async ({ query, country, employmentTypes, datePosted = "week" }) => {
  const key = rapidApiKey();
  if (!key) return skip("JSearch", "set RAPIDAPI_KEY");

  const { data } = await http.get("https://jsearch.p.rapidapi.com/search", {
    headers: { "x-rapidapi-key": key, "x-rapidapi-host": "jsearch.p.rapidapi.com" },
    params: {
      query,
      page: 1,
      num_pages: Number(process.env.JSEARCH_PAGES) || 1,
      date_posted: datePosted,
      ...(country && { country }),
      ...(employmentTypes && { employment_types: employmentTypes }),
    },
  });

  return (data.data || []).map((j) => {
    const location = [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", ") || (j.job_is_remote ? "Remote" : "");
    const direct = (j.apply_options || []).find((a) => a.is_direct)?.apply_link;
    return {
      id: `jsearch-${j.job_id}`,
      title: j.job_title,
      company: j.employer_name || "Company not disclosed",
      logo: j.employer_logo || null,
      location,
      isRemote: Boolean(j.job_is_remote),
      employmentType: { FULLTIME: "Full Time", PARTTIME: "Part Time", CONTRACTOR: "Contract", INTERN: "Internship" }[j.job_employment_type] || "Full Time",
      minSalary: j.job_min_salary,
      maxSalary: j.job_max_salary,
      currency: j.job_salary_currency || (j.job_country === "IN" ? "INR" : "USD"),
      salaryPeriod: j.job_salary_period || "YEAR",
      tags: (j.job_required_skills || []).slice(0, 5),
      category: "",
      description: snippet(j.job_description),
      postedAt: toUnix(j.job_posted_at_timestamp || j.job_posted_at_datetime_utc),
      applyUrl: direct || j.job_apply_link,
      source: j.job_publisher || "JSearch",
      region: j.job_country === "IN" ? "India" : "International",
    };
  });
};

// ---------- Himalayas (free, remote jobs worldwide) ----------
const himalayas = async () => {
  const { data } = await http.get("https://himalayas.app/jobs/api", { params: { limit: 20 } });
  return (data.jobs || []).map((j) => {
    const regions = Array.isArray(j.locationRestrictions) ? j.locationRestrictions : [];
    return {
      id: `himalayas-${j.guid}`,
      title: j.title,
      company: j.companyName,
      logo: j.companyLogo || null,
      location: regions.length ? `Remote (${regions.slice(0, 2).join(", ")})` : "Remote (Worldwide)",
      isRemote: true,
      employmentType: j.employmentType || "Full Time",
      minSalary: j.minSalary,
      maxSalary: j.maxSalary,
      currency: j.currency || "USD",
      salaryPeriod: j.salaryPeriod || "YEAR",
      tags: (j.categories || []).slice(0, 5),
      seniority: j.seniority,
      category: j.parentCategories?.[0] || "",
      description: snippet(j.excerpt || j.description),
      postedAt: toUnix(j.pubDate),
      applyUrl: j.applicationLink,
      source: "Himalayas",
      region: regions.some((r) => isIndia(r)) ? "India" : "International",
    };
  });
};

// ---------- Arbeitnow (free, international / Europe) ----------
const arbeitnow = async () => {
  const { data } = await http.get("https://www.arbeitnow.com/api/job-board-api");
  return (data.data || []).slice(0, 50).map((j) => ({
    id: `arbeitnow-${j.slug}`,
    title: j.title,
    company: j.company_name,
    logo: null,
    location: j.remote ? `Remote${j.location ? ` (${j.location})` : ""}` : j.location,
    isRemote: Boolean(j.remote),
    employmentType: /intern/i.test((j.job_types || []).join(" ")) ? "Internship" : (j.job_types || [])[0] || "Full Time",
    minSalary: null,
    maxSalary: null,
    currency: "EUR",
    tags: (j.tags || []).slice(0, 5),
    category: "",
    description: snippet(j.description),
    postedAt: toUnix(j.created_at),
    applyUrl: j.url,
    source: "Arbeitnow",
    region: isIndia(j.location) ? "India" : "International",
  }));
};

// Cache lifetimes are tuned to each API's free quota.
// `visitor` ({ ip, userAgent }) is forwarded to sources that require it (Careerjet).
export const jobSources = (visitor) => [
  cached("careerjet:jobs:in", hours(3), () => careerjet({}, visitor)),
  cached("jooble:jobs:in:batch", hours(12), () => joobleBatch(JOOBLE_JOB_SEARCHES)),
  cached("jsearch:jobs:in", hours(24), () => jsearch({ query: "jobs in India", country: "in" })),
  cached("jsearch:jobs:intl", hours(24), () => jsearch({ query: "remote jobs", country: "us" })),
  cached("himalayas:jobs", hours(2), himalayas),
  cached("arbeitnow:jobs", hours(6), arbeitnow),
];

export const internshipSources = (visitor) => [
  cached("careerjet:interns:in", hours(3), () => careerjet({ contractType: "i" }, visitor)),
  cached("jooble:interns:in:batch", hours(12), () => joobleBatch(JOOBLE_INTERNSHIP_SEARCHES)),
  cached("jsearch:interns:in", hours(24), () =>
    jsearch({ query: "internship in India", country: "in", employmentTypes: "INTERN", datePosted: "month" })
  ),
  cached("jsearch:interns:intl", hours(24), () =>
    jsearch({ query: "remote internship", country: "us", employmentTypes: "INTERN", datePosted: "month" })
  ),
  // Keyless sources share the job caches; keep only their internship roles
  cached("arbeitnow:jobs", hours(6), arbeitnow).then((list) => list.filter((o) => o.employmentType === "Internship")),
  cached("himalayas:jobs", hours(2), himalayas).then((list) =>
    list.filter((o) => /intern/i.test(`${o.employmentType} ${o.title}`))
  ),
];

// ---------- Shapes the existing pages already understand ----------

// Himalayas-style job object (see client Jobs.jsx / Dashboard.jsx)
export const toJob = (o) => ({
  guid: o.id,
  id: o.id,
  title: o.title,
  companyName: o.company,
  companyLogo: o.logo,
  employmentType: o.employmentType,
  minSalary: o.minSalary,
  maxSalary: o.maxSalary,
  currency: o.currency,
  salaryText: salaryText(o.minSalary, o.maxSalary, o.currency, o.salaryPeriod) || o.salaryLabel || null,
  seniority: o.seniority || [],
  locationRestrictions: [o.location || (o.isRemote ? "Remote" : "Not specified")],
  workMode: workModeOf(o.location, o.isRemote),
  categories: o.tags,
  category: o.category,
  description: o.description,
  excerpt: o.description,
  pubDate: o.postedAt,
  applicationLink: o.applyUrl,
  source: o.source,
  region: o.region,
});

// Normalized internship object (see client Internships.jsx)
export const toInternship = (o) => {
  // Stipends are shown per month in rupees; other currencies are shown as text
  const inr = (o.currency || "INR").toUpperCase() === "INR";
  const perMonth = (v) => (v ? (/YEAR/i.test(o.salaryPeriod || "YEAR") ? Math.round(v / 12) : v) : null);
  return {
    id: o.id,
    company: o.company,
    role: o.title,
    location: o.location || (o.isRemote ? "Remote" : "Not specified"),
    type: o.isRemote ? "Remote" : "In-office",
    duration: "Not specified",
    stipend: inr ? perMonth(o.minSalary || o.maxSalary) : null,
    stipendText: (inr ? null : salaryText(o.minSalary, o.maxSalary, o.currency, o.salaryPeriod)) || o.salaryLabel || null,
    tags: o.tags,
    category: o.category || "General",
    featured: false,
    logo: o.logo || avatarFor(o.company),
    applicants: null,
    openings: null,
    description: o.description,
    applyUrl: o.applyUrl || "#",
    postedDate: new Date(o.postedAt * 1000).toISOString(),
    source: o.source,
    region: o.region,
  };
};
