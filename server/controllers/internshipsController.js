import axios from "axios";
import Application from "../models/Application.js";

let internshipCache = null;
let internshipCacheTime = 0;

const CACHE_DURATION = 24 * 60 * 60 * 1000;

const normalizeInternshipData = (apiResponse) => {
  let dataArray = [];

  if (Array.isArray(apiResponse)) {
    dataArray = apiResponse;
  } else {
    dataArray = Object.values(apiResponse);
  }

  return dataArray.map((item, idx) => ({
    id: item.id || `internship-${idx + 1}`,
    company: item.organization || "Unknown Company",
    role: item.title || "Internship",
    location:
      item.locations_derived?.[0] ||
      item.addressLocality ||
      item.addressRegion ||
      "Remote",
    type: item.employment_type?.[0] || "Intern",
    duration: "Not specified",

    stipend: Math.floor(Math.random() * 20000) + 5000,

    tags: [],
    category: item.linkedin_org_industry || "General",
    featured: false,
    logo:
      item.organization_logo ||
      "https://upload.wikimedia.org/wikipedia/commons/a/ac/No_image_available.svg",
    applicants: Math.floor(Math.random() * 200),
    openings: Math.floor(Math.random() * 5) + 1,
    description: item.linkedin_org_description || "No description available.",
    applyUrl: item.external_apply_url || item.url || "#",
    postedDate: item.date_posted || new Date().toISOString(),
  }));
};

export const getInternships = async (req, res) => {
  try {
    const now = Date.now();

    if (internshipCache && now - internshipCacheTime < CACHE_DURATION) {
      console.log("✔ Serving internships from CACHE");
      return res.status(200).json({ success: true, data: internshipCache });
    }

    console.log("Fetching internships from RapidAPI…");

    const options = {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": process.env.REACT_APP_RAPIDAPI_KEY,
        "X-RapidAPI-Host": "internships-api.p.rapidapi.com",
      },
    };

    const response = await fetch(
      "https://internships-api.p.rapidapi.com/active-jb-7d",
      options
    );

    const apiResponse = await response.json();

    //console.log("Raw API Response:", apiResponse);


    if (!Array.isArray(apiResponse)) {
      throw new Error("API Error / Quota Exceeded");
    }

    const normalizedData = normalizeInternshipData(apiResponse);

    internshipCache = normalizedData;
    internshipCacheTime = now;

    console.log("✔ Cache Updated");

    res.status(200).json({ success: true, data: normalizedData });

  } catch (error) {
    console.error("❌ Internship API failed:", error.message);

    if (internshipCache) {
      console.log("⚠ Serving OLD CACHE due to API failure");
      return res.status(200).json({ success: true, data: internshipCache });
    }

    const fallback = [
      {
        id: 1,
        role: "Web Development Intern",
        company: "HireHut",
        location: "Remote",
        stipend: 8000,
        duration: "3 months",
        tags: ["React", "Node.js"],
        featured: true,
        applicants: 50,
        openings: 2,
        type: "Remote",
        logo: "https://cdn-icons-png.flaticon.com/512/5968/5968292.png",
      },
    ];

    return res.status(200).json({ success: true, data: fallback });
  }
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
