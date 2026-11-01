import Application from "../models/Application.js";
import Internship from "../models/Internship.js";
import { getPostedContent } from "../services/postedContent.js";
import { internshipSources, toInternship } from "../services/sources/openings.js";
import { cached, collect, dedupe, hours, visitorOf } from "../services/sources/cache.js";
import { snippet, toUnix } from "../services/sources/text.js";

// Internships API on RapidAPI (LinkedIn + company career sites), already used by HireHut
const rapidInternships = async () => {
  const key = process.env.RAPIDAPI_KEY || process.env.REACT_APP_RAPIDAPI_KEY;
  if (!key) return [];

  // The provider renames endpoints; copy the current path from your RapidAPI dashboard if this 404s
  const path = process.env.INTERNSHIPS_API_PATH || "/active-jb-7d";
  const response = await fetch(`https://internships-api.p.rapidapi.com${path}`, {
    headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": "internships-api.p.rapidapi.com" },
    signal: AbortSignal.timeout(15000),
  });
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error(list?.message || "Internships API error / quota exceeded");

  return list.map((item) => {
    const location = item.locations_derived?.[0] || item.addressLocality || item.addressRegion || "";
    return {
      id: `rapid-${item.id}`,
      title: item.title || "Internship",
      company: item.organization || "Company not disclosed",
      logo: item.organization_logo || null,
      location: location || (item.remote_derived ? "Remote" : "Not specified"),
      isRemote: Boolean(item.remote_derived),
      tags: [],
      category: item.linkedin_org_industry || "",
      description: snippet(item.linkedin_org_description),
      postedAt: toUnix(item.date_posted),
      applyUrl: item.external_apply_url || item.url,
      source: /linkedin\.com/i.test(item.url || "") ? "LinkedIn" : "Company site",
      region: /india/i.test(location) ? "India" : "International",
    };
  });
};

// GET /api/internships: HireHut posts first, then real internships from every configured source
export const getInternships = async (req, res) => {
  const [posted, openings] = await Promise.all([
    getPostedContent("internship"),
    collect([...internshipSources(visitorOf(req)), cached("rapidapi:internships", hours(24), rapidInternships)]),
  ]);

  const external = dedupe(openings, (o) => `${o.title} ${o.company}`)
    .sort((a, b) => b.postedAt - a.postedAt)
    .map(toInternship);

  res.status(200).json({ success: true, data: [...posted, ...external] });
};

export const applyToInternship = async (req, res) => {
  try {
    const { internshipId, internshipTitle, company, applyUrl } = req.body;
    const userId = req.user._id;

    const exists = await Application.findOne({ userId, internshipId });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "You already applied for this internship",
      });
    }

    const newApp = new Application({
      userId,
      internshipId,
      internshipTitle,
      company,
      applyUrl,
    });

    await newApp.save();

    res.status(201).json({ success: true, message: "Applied Successfully!" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const createInternship = async (req, res) => {
  try {
    const newInternship = new Internship(req.body);
    await newInternship.save();
    res.status(201).json({ success: true, data: newInternship });
  } catch (error) {
    console.error(error);
    res
      .status(400)
      .json({ success: false, message: "Failed to create internship" });
  }
};
