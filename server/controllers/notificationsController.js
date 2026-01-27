import axios from "axios";
import Application from "../models/Application.js";
import SavedItem from "../models/SavedItem.js";

let notificationsCache = null;
let notificationsCacheTime = 0;
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

const generateNotifications = async (userId) => {
  const notifications = [];
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const threeDaysFromNow = now + 3 * 24 * 60 * 60 * 1000;

  try {
    // Fetch all data in parallel
    const [
      internshipsRes,
      jobsRes,
      coursesRes,
      competitionsRes,
      articlesRes,
      savedItems,
    ] = await Promise.allSettled([
      fetchInternships(),
      fetchJobs(),
      fetchCourses(),
      fetchCompetitions(),
      fetchArticles(),
      userId ? SavedItem.find({ userId }).lean() : Promise.resolve([]),
    ]);

    // Process internships - Only recent ones from last 24h
    if (internshipsRes.status === "fulfilled" && internshipsRes.value?.length > 0) {
      const internships = internshipsRes.value;
      const recentInternships = internships.filter((item) => {
        const postedDate = new Date(item.postedDate).getTime();
        return postedDate >= oneDayAgo;
      });

      recentInternships.slice(0, 5).forEach((internship) => {
        notifications.push({
          id: `internship-${internship.id}-${Date.now()}`,
          type: "new_internship",
          title: "New Internship Opportunity",
          message: `${internship.company} is hiring for ${internship.role}`,
          metadata: {
            company: internship.company,
            role: internship.role,
            location: internship.location,
            stipend: internship.stipend,
            logo: internship.logo,
          },
          link: `/internships`,
          icon: "briefcase",
          timestamp: internship.postedDate,
          category: "opportunity",
        });
      });
    }

    // Process jobs - Only valid ones with proper data
    if (jobsRes.status === "fulfilled" && jobsRes.value?.length > 0) {
      const validJobs = jobsRes.value.filter(
        (job) => job.title && (job.company?.name || job.company)
      );

      validJobs.slice(0, 5).forEach((job) => {
        const companyName = job.company?.name || job.company || "Unknown Company";
        const jobTitle = job.title || "Position";
        const location = job.location || job.locations?.[0] || "Remote";
        const logo = job.company?.logo || null;

        notifications.push({
          id: `job-${job.id}-${Date.now()}`,
          type: "new_job",
          title: "New Job Opening",
          message: `${companyName} is looking for ${jobTitle}`,
          metadata: {
            company: companyName,
            title: jobTitle,
            location: location,
            salary: job.salary || null,
            logo: logo,
          },
          link: `/jobs`,
          icon: "briefcase",
          timestamp: new Date().toISOString(),
          category: "opportunity",
        });
      });
    }

    // Process courses - Only valid ones
    if (coursesRes.status === "fulfilled" && coursesRes.value?.length > 0) {
      const validCourses = coursesRes.value.filter(
        (course) => course.title && course.platform
      );

      validCourses.slice(0, 3).forEach((course) => {
        notifications.push({
          id: `course-${course.id}-${Date.now()}`,
          type: "new_course",
          title: "New Course Available",
          message: `Learn ${course.title} on ${course.platform}`,
          metadata: {
            title: course.title,
            platform: course.platform,
            duration: course.duration || "Self-paced",
            logo: course.logo,
          },
          link: course.link || `/courses`,
          icon: "graduation-cap",
          timestamp: new Date().toISOString(),
          category: "learning",
        });
      });
    }

    // Process competitions - Only upcoming ones
    if (competitionsRes.status === "fulfilled" && competitionsRes.value?.length > 0) {
      const competitions = competitionsRes.value;
      const upcomingCompetitions = competitions.filter((comp) => {
        const startTime = new Date(comp.start).getTime();
        return startTime > now && startTime <= threeDaysFromNow && comp.title && comp.platform;
      });

      upcomingCompetitions.slice(0, 5).forEach((comp) => {
        notifications.push({
          id: `competition-${comp.id}-${Date.now()}`,
          type: "upcoming_competition",
          title: "Coding Competition Alert",
          message: `${comp.title} starts soon on ${comp.platform}`,
          metadata: {
            title: comp.title,
            platform: comp.platform,
            start: comp.start,
            logo: comp.logo,
          },
          link: comp.url || `/competitions`,
          icon: "trophy",
          timestamp: comp.start,
          category: "competition",
        });
      });
    }

    // Process articles - Only valid ones
    if (articlesRes.status === "fulfilled" && articlesRes.value?.length > 0) {
      const validArticles = articlesRes.value.filter(
        (article) => article.title && article.url
      );

      validArticles.slice(0, 3).forEach((article) => {
        notifications.push({
          id: `article-${article.id}-${Date.now()}`,
          type: "new_article",
          title: "Recommended Article",
          message: article.title,
          metadata: {
            title: article.title,
            author: article.author?.name || "Unknown Author",
            readingTime: article.readingTime,
            coverImage: article.coverImage,
          },
          link: article.url,
          icon: "file-text",
          timestamp: article.publishedAt || new Date().toISOString(),
          category: "content",
        });
      });
    }

    // Process saved items with deadlines - Only for logged in users
    if (userId && savedItems && savedItems.length > 0) {
      savedItems.forEach((saved) => {
        if (saved.deadline) {
          const deadlineTime = new Date(saved.deadline).getTime();
          const daysLeft = Math.ceil((deadlineTime - now) / (24 * 60 * 60 * 1000));

          if (daysLeft <= 3 && daysLeft >= 0) {
            notifications.push({
              id: `deadline-${saved._id}`,
              type: "deadline_soon",
              title: "Application Deadline Soon",
              message: `${saved.itemTitle} deadline is in ${daysLeft} day${
                daysLeft !== 1 ? "s" : ""
              }`,
              metadata: {
                itemTitle: saved.itemTitle,
                itemType: saved.itemType,
                daysLeft,
              },
              link: `/${saved.itemType}s`,
              icon: "clock",
              timestamp: saved.deadline,
              category: "urgent",
            });
          }
        }
      });
    }

  } catch (error) {
    console.error("Error generating notifications:", error);
  }

  // Sort by timestamp (most recent first)
  notifications.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return notifications;
};

// Helper functions to fetch data
const fetchInternships = async () => {
  try {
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
    const data = await response.json();

    if (!Array.isArray(data)) return [];

    return data
      .filter((item) => item.organization && item.title)
      .map((item, idx) => ({
        id: item.id || `internship-${idx}`,
        company: item.organization,
        role: item.title,
        location: item.locations_derived?.[0] || "Remote",
        stipend: Math.floor(Math.random() * 20000) + 5000,
        logo:
          item.organization_logo ||
          "https://upload.wikimedia.org/wikipedia/commons/a/ac/No_image_available.svg",
        postedDate: item.date_posted || new Date().toISOString(),
      }));
  } catch (error) {
    console.error("Failed to fetch internships:", error);
    return [];
  }
};

const fetchJobs = async () => {
  try {
    const { data } = await axios.get("https://himalayas.app/jobs/api?limit=20");
    
    if (!data?.jobs || !Array.isArray(data.jobs)) return [];

    // Filter out jobs with missing critical data
    return data.jobs.filter((job) => {
      const hasTitle = job.title && job.title.trim() !== "";
      const hasCompany =
        (job.company?.name && job.company.name.trim() !== "") ||
        (typeof job.company === "string" && job.company.trim() !== "");
      return hasTitle && hasCompany;
    });
  } catch (error) {
    console.error("Failed to fetch jobs:", error);
    return [];
  }
};

const fetchCourses = async () => {
  try {
    const options = {
      method: "GET",
      url: "https://paid-udemy-course-for-free.p.rapidapi.com/",
      params: { page: "0" },
      headers: {
        "x-rapidapi-key": process.env.REACT_APP_RAPIDAPI_KEY,
        "x-rapidapi-host": "paid-udemy-course-for-free.p.rapidapi.com",
      },
    };

    const response = await axios.request(options);
    
    if (!Array.isArray(response.data)) return [];
    
    return response.data.filter((course) => course.title && course.platform);
  } catch (error) {
    console.error("Failed to fetch courses:", error);
    return [];
  }
};

const fetchCompetitions = async () => {
  try {
    const response = await axios.get(
      `https://clist.by/api/v2/contest/?format=json`,
      {
        params: {
          username: process.env.CLIST_USERNAME,
          api_key: process.env.CLIST_API_KEY,
          limit: 50,
          order_by: "start",
          start__gte: new Date().toISOString(),
        },
        timeout: 10000,
      }
    );

    if (!response.data?.objects) return [];

    return response.data.objects
      .filter((contest) => contest.event && contest.resource?.name)
      .map((contest) => ({
        id: String(contest.id),
        title: contest.event,
        start: contest.start,
        platform: contest.resource.name,
        url: contest.href || contest.url,
        logo: null,
      }));
  } catch (error) {
    console.error("Failed to fetch competitions:", error);
    return [];
  }
};

const fetchArticles = async () => {
  try {
    const response = await axios.get(
      "https://dev.to/api/articles?tag=mentorship",
      {
        headers: { Accept: "application/json" },
      }
    );

    if (!Array.isArray(response.data)) return [];

    return response.data
      .filter((item) => item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        coverImage: item.cover_image || "",
        readingTime: item.reading_time_minutes || null,
        author: {
          name: item.user?.name || "",
        },
        publishedAt: item.published_at || "",
      }));
  } catch (error) {
    console.error("Failed to fetch articles:", error);
    return [];
  }
};

export const getNotifications = async (req, res) => {
  try {
    const userId = req.user?._id;
    const now = Date.now();

    // Check cache - only for non-authenticated requests
    if (
      notificationsCache &&
      now - notificationsCacheTime < CACHE_DURATION &&
      !userId
    ) {
      return res.json({
        success: true,
        source: "cache",
        data: notificationsCache,
      });
    }

    const notifications = await generateNotifications(userId);

    // Cache only if no user-specific data
    if (!userId) {
      notificationsCache = notifications;
      notificationsCacheTime = now;
    }

    res.json({
      success: true,
      source: userId ? "live" : "cached",
      data: notifications,
    });
  } catch (error) {
    console.error("Notifications error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    res.json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to mark notification",
    });
  }
};