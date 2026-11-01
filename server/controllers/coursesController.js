import axios from "axios";
import { getPostedContent } from "../services/postedContent.js";

let coursesCache = null;
let cacheTime = 0;
const CACHE_DURATION = 12 * 60 * 60 * 1000;

// Platform logo mappings
const PLATFORM_LOGOS = {
  Udemy: "https://www.udemy.com/staticx/udemy/images/v7/logo-udemy.svg",
  Coursera:
    "https://about.coursera.org/static/whiteCoursera-23ec484f7a9c05b9c8f5e5b1b4e0c9e8.svg",
  edX: "https://www.edx.org/images/logos/edx-logo-elm.svg",
  Khan: "https://cdn.kastatic.org/images/khan-logo-vertical-transparent.png",
  freeCodeCamp: "https://cdn.freecodecamp.org/universal/favicons/favicon.ico",
  MIT: "https://web.mit.edu/favicon.ico",
  Harvard: "https://www.harvard.edu/favicon.ico",
  Stanford: "https://www.stanford.edu/favicon.ico",
  Google: "https://www.google.com/favicon.ico",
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

export const getCourses = async (req, res) => {
  const posted = await getPostedContent("course");
  try {
    const now = Date.now();

    if (coursesCache && now - cacheTime < CACHE_DURATION) {
      console.log("✔ Serving Courses from CACHE");
      return res.json([...posted, ...coursesCache]);
    }

    const options = {
      method: "GET",
      url: "https://paid-udemy-course-for-free.p.rapidapi.com/",
      params: { page: "0" },
      headers: {
        "x-rapidapi-key": "a2e66f5d61msh86c436de449bd17p128e98jsn165e43aa870e",
        "x-rapidapi-host": "paid-udemy-course-for-free.p.rapidapi.com",
      },
    };

    const response = await axios.request(options);

    const coursesWithLogos = response.data.map((course) => ({
      ...course,
      logo: findLogo(course.platform || course.provider || "Unknown"),
    }));

    coursesCache = coursesWithLogos;
    cacheTime = now;

    console.log("✔ Fetched Courses from API & Cached");
    return res.json([...posted, ...coursesWithLogos]);
  } catch (error) {
    console.error("❌ Courses API failed:", error.message);

    const fallbackCourses = [
      {
        id: 1,
        title: "React for Beginners",
        platform: "freeCodeCamp",
        duration: "8 hrs",
        link: "https://freecodecamp.org/learn",
      },
      {
        id: 2,
        title: "Node.js Essentials",
        platform: "Coursera",
        duration: "10 hrs",
        link: "https://coursera.org",
      },
    ];

    const fallbackWithLogos = fallbackCourses.map((course) => ({
      ...course,
      logo: findLogo(course.platform),
    }));

    return res.json([...posted, ...fallbackWithLogos]);
  }
};
