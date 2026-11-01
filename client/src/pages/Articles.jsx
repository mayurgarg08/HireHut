import React, { useState, useMemo, useEffect } from "react";
import {
  Users,
  Search,
  Filter,
  BookmarkPlus,
  Star,
  ChevronDown,
  X,
  Clock,
  ExternalLink,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import { trackPostClick } from "@/lib/auth";
import HireHutBadge from "../components/HireHutBadge";
import { API_URL } from "@/lib/config";

export default function MentorshipsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    tags: [],
    readingTime: [],
  });
  const [bookmarked, setBookmarked] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(15);
  const [loading, setLoading] = useState(false);
  const [allMentorships, setAllMentorships] = useState([]);

  const toggleBookmark = (id) => {
    setBookmarked((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleFilterChange = (filterType, value) => {
    setSelectedFilters((prev) => {
      const currentFilters = prev[filterType];
      const newFilters = currentFilters.includes(value)
        ? currentFilters.filter((item) => item !== value)
        : [...currentFilters, value];
      return { ...prev, [filterType]: newFilters };
    });
  };

  const clearAllFilters = () => {
    setSelectedFilters({
      tags: [],
      readingTime: [],
    });
    setSearchQuery("");
  };

  const handleLoadMore = () => {
    setVisibleCount(filteredMentorships.length);
  };

  const filteredMentorships = useMemo(() => {
    return allMentorships.filter((item) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesAuthor = item.author.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesTags = item.tags.some((tag) =>
          tag.toLowerCase().includes(q),
        );
        if (!matchesTitle && !matchesAuthor && !matchesDesc && !matchesTags)
          return false;
      }

      if (
        selectedFilters.tags.length > 0 &&
        !selectedFilters.tags.some((tag) => item.tags.includes(tag))
      ) {
        return false;
      }

      if (
        selectedFilters.readingTime.length > 0 &&
        !selectedFilters.readingTime.some((time) => {
          if (time === "0-5 min" && item.readingTime <= 5) return true;
          if (
            time === "5-15 min" &&
            item.readingTime > 5 &&
            item.readingTime <= 15
          )
            return true;
          if (time === "15+ min" && item.readingTime > 15) return true;
          return false;
        })
      ) {
        return false;
      }

      return true;
    });
  }, [allMentorships, searchQuery, selectedFilters]);

  useEffect(() => {
    const fetchMentorships = async () => {
      try {
        setLoading(true);

        // Simulating axios call
        const response = await fetch(
          `${API_URL}/articles`,
        );
        const res = await response.json();

        let mentorshipsArr = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];

        // Generate avatar URL from name
        const getAvatarUrl = (name) => {
          const encodedName = encodeURIComponent(name || "User");
          return `https://ui-avatars.com/api/?name=${encodedName}&background=random&size=128`;
        };

        // Normalize data
        const normalized = mentorshipsArr.map((item, i) => {
          const id = item.id || i;

          return {
            id,
            title: item.title || "Untitled Article",
            description: item.description || "No description available",
            author: item.author?.name || "Anonymous",
            username: item.author?.username || "",
            avatar:
              item.author?.profileImage ||
              getAvatarUrl(item.author?.name || "User"),
            coverImage:
              item.coverImage ||
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400",
            readingTime: item.readingTime || Math.floor(Math.random() * 10) + 3,
            tags: Array.isArray(item.tags)
              ? item.tags.slice(0, 4)
              : ["mentorship"],
            publishedAt: item.publishedAt || new Date().toISOString(),
            url: item.url || "#",
            featured: item.isPosted ? Boolean(item.featured) : Math.random() > 0.7,
            isPosted: item.isPosted,
            postId: item.postId,
          };
        });

        setAllMentorships(normalized);
      } catch (error) {
        console.error("Error fetching mentorships:", error);
        // Fallback data
        setAllMentorships([
          {
            id: 1,
            title: "How to Find the Perfect Mentor for Your Career",
            description: "Learn strategies to connect with industry experts",
            author: "Tech Mentor",
            username: "techmentor",
            avatar:
              "https://ui-avatars.com/api/?name=Tech+Mentor&background=random&size=128",
            coverImage:
              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400",
            readingTime: 5,
            tags: ["mentorship", "career", "advice"],
            publishedAt: new Date().toISOString(),
            url: "#",
            featured: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMentorships();
  }, []);

  const activeFiltersCount =
    selectedFilters.tags.length + selectedFilters.readingTime.length;

  // Get unique tags from all mentorships
  const allTags = useMemo(() => {
    const tags = new Set();
    allMentorships.forEach((item) => {
      item.tags.forEach((tag) => tags.add(tag));
    });
    return Array.from(tags).slice(0, 10);
  }, [allMentorships]);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="mt-[3px]">
          {/* Hero Section */}
          <div className="bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 text-white py-12">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-6">
                <h2 className="text-3xl md:text-4xl font-bold mb-3">
                  Connect with Industry Experts
                </h2>
                <p className="text-lg text-pink-100">
                  Explore articles and guidance from top professionals
                </p>
              </div>

              {/* Search Bar */}
              <div className="max-w-4xl mx-auto">
                <div className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2">
                  <div className="flex-1 flex items-center px-4 py-2 bg-gray-50 rounded-xl">
                    <Search className="w-5 h-5 text-gray-400 mr-3" />
                    <input
                      type="text"
                      placeholder="Search mentorship articles, authors, topics..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                    />
                  </div>
                  <button className="px-6 py-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300">
                    Find Resources
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-6 lg:px-16">
            {/* Stats Section */}
            <div className="max-w-screen-2xl mx-auto -mt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {[
                  {
                    label: "Articles",
                    value: allMentorships.length,
                    icon: "📚",
                  },
                  { label: "Authors", value: "500+", icon: "👨‍🏫" },
                  { label: "Readers", value: "50K+", icon: "👥" },
                  { label: "Topics", value: "100+", icon: "🎯" },
                ].map((stat, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl p-4 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <div className="text-2xl mb-1">{stat.icon}</div>
                    <div className="text-xl font-bold text-gray-800">
                      {stat.value}
                    </div>
                    <div className="text-xs text-gray-600">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Content */}
            <div className="max-w-screen-2xl mx-auto pb-12">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Filters Sidebar */}
                <div className="lg:w-72">
                  <div className="bg-white rounded-xl shadow-lg p-5 sticky top-4">
                    <div className="flex items-center justify-between mb-5">
                      <h3 className="text-lg font-bold text-gray-800 flex items-center">
                        <Filter className="w-5 h-5 mr-2" />
                        Filters{" "}
                        {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                      </h3>
                      {activeFiltersCount > 0 && (
                        <button
                          onClick={clearAllFilters}
                          className="text-sm text-pink-600 hover:text-pink-700 font-medium"
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    <div className="space-y-5">
                      {/* Tags Filter */}
                      <div>
                        <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                          Topics
                        </h4>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                          {allTags.length > 0 ? (
                            allTags.map((tag) => (
                              <label
                                key={tag}
                                className="flex items-center cursor-pointer group"
                              >
                                <input
                                  type="checkbox"
                                  className="w-4 h-4 text-pink-600 rounded"
                                  checked={selectedFilters.tags.includes(tag)}
                                  onChange={() =>
                                    handleFilterChange("tags", tag)
                                  }
                                />
                                <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                  {tag}
                                </span>
                              </label>
                            ))
                          ) : (
                            <p className="text-sm text-gray-500">
                              No tags available
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Reading Time */}
                      <div>
                        <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                          Reading Time
                        </h4>
                        <div className="space-y-1.5">
                          {["0-5 min", "5-15 min", "15+ min"].map((time) => (
                            <label
                              key={time}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-pink-600 rounded"
                                checked={selectedFilters.readingTime.includes(
                                  time,
                                )}
                                onChange={() =>
                                  handleFilterChange("readingTime", time)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {time}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Articles List */}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xl font-bold text-gray-800">
                      Career Articles & Insights{" "}
                      <span className="text-gray-500 text-base font-normal">
                        ({filteredMentorships.length} found)
                      </span>
                    </h3>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600">Sort by:</span>
                      <select className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500">
                        <option>Most Recent</option>
                        <option>Most Popular</option>
                        <option>Reading Time</option>
                      </select>
                    </div>
                  </div>

                  {/* Active Filters Display */}
                  {activeFiltersCount > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2">
                      {selectedFilters.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm"
                        >
                          {tag}
                          <X
                            className="w-4 h-4 ml-1 cursor-pointer"
                            onClick={() => handleFilterChange("tags", tag)}
                          />
                        </span>
                      ))}
                      {selectedFilters.readingTime.map((time) => (
                        <span
                          key={time}
                          className="inline-flex items-center px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm"
                        >
                          {time}
                          <X
                            className="w-4 h-4 ml-1 cursor-pointer"
                            onClick={() =>
                              handleFilterChange("readingTime", time)
                            }
                          />
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Articles Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                    {loading ? (
                      <div className="col-span-full flex flex-col items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-pink-600 mb-3" />
                        <p className="text-gray-600">
                          Loading Career Articles & Insights...
                        </p>
                      </div>
                    ) : filteredMentorships.length > 0 ? (
                      filteredMentorships.slice(0, visibleCount).map((item) => (
                        <div key={item.id} className="px-0 h-full">
                          <div className="h-full flex flex-col rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group border border-white/20 backdrop-blur-xl bg-gradient-to-br from-white/40 to-white/10 hover:from-pink-50/60 hover:to-purple-50/60">
                            {/* Featured Ribbon */}
                            {item.featured && (
                              <div className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-3 py-1.5 flex items-center justify-between">
                                <span className="text-xs font-semibold flex items-center">
                                  <Star
                                    className="w-3 h-3 mr-1"
                                    fill="currentColor"
                                  />
                                  Featured
                                </span>
                                <span className="text-xs">
                                  {item.readingTime} min read
                                </span>
                              </div>
                            )}

                            {/* Cover Image */}
                            <div className="relative h-40 overflow-hidden bg-gray-200">
                              <img
                                src={item.coverImage}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                onError={(e) => {
                                  e.target.src =
                                    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400";
                                }}
                              />
                              <div className="absolute top-2 right-2">
                                <button
                                  onClick={() => toggleBookmark(item.id)}
                                  className={`p-2 rounded-xl backdrop-blur-md transition-all ${
                                    bookmarked.includes(item.id)
                                      ? "bg-pink-600 text-white"
                                      : "bg-white/80 text-gray-700 hover:bg-white"
                                  }`}
                                >
                                  <BookmarkPlus
                                    className="w-5 h-5"
                                    fill={
                                      bookmarked.includes(item.id)
                                        ? "currentColor"
                                        : "none"
                                    }
                                  />
                                </button>
                              </div>
                            </div>

                            {/* Card Body */}
                            <div className="p-5 flex flex-col gap-3 flex-1">
                              {/* Author Info */}
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.avatar}
                                  alt={item.author}
                                  className="w-10 h-10 rounded-full object-cover border-2 border-white shadow"
                                  onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.author)}&background=random&size=128`;
                                  }}
                                />
                                <div>
                                  <p className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                                    {item.author}
                                    {item.isPosted && <HireHutBadge />}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {new Date(
                                      item.publishedAt,
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </p>
                                </div>
                              </div>

                              {/* Title */}
                              <h4 className="text-base font-bold text-gray-900 group-hover:text-pink-700 transition-colors line-clamp-2 min-h-[3rem]">
                                {item.title}
                              </h4>

                              {/* Description */}
                              <p className="text-sm text-gray-600 line-clamp-2">
                                {item.description}
                              </p>

                              {/* Reading Time */}
                              <div className="flex items-center gap-1 text-xs text-gray-600">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{item.readingTime} min read</span>
                              </div>

                              {/* Tags */}
                              <div className="flex flex-wrap gap-2 mt-2">
                                {item.tags.slice(0, 3).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>

                              {/* CTA - Footer */}
                              <div className="pt-3 mt-auto border-t border-gray-200 flex items-center justify-between">
                                <div className="text-sm text-gray-600">
                                  Read full article
                                </div>

                                <button
                                  onClick={() => {
                                    // In-app articles count their own views
                                    if (item.url?.startsWith("http")) trackPostClick(item);
                                    if (item.url && item.url !== "#") {
                                      window.open(item.url, "_blank");
                                    }
                                  }}
                                  className="px-5 py-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-xl text-sm font-semibold hover:scale-[1.03] active:scale-95 transition-all shadow-md flex items-center gap-2"
                                >
                                  Read Now
                                  <ExternalLink className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="bg-white rounded-lg shadow-md p-8 text-center col-span-full">
                        <div className="text-6xl mb-4">🔍</div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                          No articles found
                        </h3>
                        <p className="text-gray-600 mb-4">
                          Try adjusting your filters or search query
                        </p>
                        <button
                          onClick={clearAllFilters}
                          className="px-6 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Load More */}
                  {visibleCount < filteredMentorships.length && (
                    <div className="text-center mt-6">
                      <button
                        onClick={handleLoadMore}
                        className="px-6 py-2.5 bg-white text-pink-600 border-2 border-pink-600 rounded-lg font-semibold hover:bg-pink-50 transition-all duration-300 flex items-center mx-auto text-sm"
                      >
                        Load More Articles
                        <ChevronDown className="w-4 h-4 ml-2" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
