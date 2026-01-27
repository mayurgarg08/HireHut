// controllers/articlesController.js
import axios from "axios";

let articlesCache = null;
let cacheTime = 0;
const CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 hours

export const getArticles = async (req, res) => {
  try {
    const now = Date.now();

    // Serve from cache
    if (articlesCache && now - cacheTime < CACHE_DURATION) {
      return res.json({
        source: "cache",
        count: articlesCache.length,
        data: articlesCache,
      });
    }

    // Fetch from Dev.tos
    const url = "https://dev.to/api/articles?tag=mentorship";

    const response = await axios.get(url, {
      headers: { Accept: "application/json" },
    });

    const articles = response.data;

    const normalized = articles.map((item) => ({
      id: item.id,
      title: item.title || "",
      description: item.description || "",
      url: item.url || "",
      coverImage: item.cover_image || item.social_image || "",
      readingTime: item.reading_time_minutes || null,

      author: {
        name: item.user?.name || "",
        username: item.user?.username || "",
        profileImage: item.user?.profile_image || "",
      },

      tags: item.tag_list || [],
      publishedAt: item.published_at || "",
    }));

    articlesCache = normalized;
    cacheTime = now;

    res.json({
      source: "live",
      count: normalized.length,
      data: normalized,
    });
  } catch (error) {
    console.error("Articles API Error:", error.message);
    res.status(500).json({
      error: "Failed to fetch Articles articles",
      details: error.message,
    });
  }
};
