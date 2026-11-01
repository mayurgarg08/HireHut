import React, { useState, useMemo, useEffect } from "react";
import {
  Trophy,
  Search,
  Filter,
  BookmarkPlus,
  TrendingUp,
  Star,
  ChevronDown,
  X,
  Clock,
  Users,
  Award,
  Target,
  Zap,
  Calendar,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { trackPostClick } from "@/lib/auth";
import HireHutBadge from "../components/HireHutBadge";

export default function CompetitionsPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    type: [],
    level: [],
    duration: [],
    prize: [],
    status: [],
  });
  const [bookmarked, setBookmarked] = useState([]);
  const [visibleCount, setVisibleCount] = useState(15);
  const [loading, setLoading] = useState(false);
  const [allCompetitions, setAllCompetitions] = useState([]);

  const toggleBookmark = (id) => {
    setBookmarked((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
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
      type: [],
      level: [],
      duration: [],
      prize: [],
      status: [],
    });
    setSearchQuery("");
  };

  const handleLoadMore = () => {
    setVisibleCount(filteredCompetitions.length);
  };

  const filteredCompetitions = useMemo(() => {
    return allCompetitions.filter((comp) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = comp.title.toLowerCase().includes(q);
        const matchesOrganizer = comp.organizer.toLowerCase().includes(q);
        const matchesTags = comp.tags.some((tag) =>
          tag.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesOrganizer && !matchesTags) return false;
      }

      if (
        selectedFilters.type.length > 0 &&
        !selectedFilters.type.includes(comp.type)
      ) {
        return false;
      }

      if (
        selectedFilters.level.length > 0 &&
        !selectedFilters.level.includes(comp.level)
      ) {
        return false;
      }

      if (
        selectedFilters.duration.length > 0 &&
        !selectedFilters.duration.some((dur) => {
          if (dur === "1-7 days" && comp.durationDays <= 7) return true;
          if (
            dur === "7-30 days" &&
            comp.durationDays > 7 &&
            comp.durationDays <= 30
          )
            return true;
          if (dur === "30+ days" && comp.durationDays > 30) return true;
          return false;
        })
      ) {
        return false;
      }

      if (
        selectedFilters.prize.length > 0 &&
        !selectedFilters.prize.some((prize) => {
          if (prize === "No Prize" && comp.prize === 0) return true;
          if (prize === "₹0-50K" && comp.prize > 0 && comp.prize < 50000)
            return true;
          if (
            prize === "₹50K-2L" &&
            comp.prize >= 50000 &&
            comp.prize < 200000
          )
            return true;
          if (prize === "₹2L+" && comp.prize >= 200000) return true;
          return false;
        })
      ) {
        return false;
      }

      if (
        selectedFilters.status.length > 0 &&
        !selectedFilters.status.includes(comp.status)
      ) {
        return false;
      }

      return true;
    });
  }, [allCompetitions, searchQuery, selectedFilters]);

  useEffect(() => {
    const fetchCompetitions = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get("/competitions");

        // Extract competitions array from response
        let competitionsArr = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
          ? res.data
          : res.data?.objects || [];

        // Normalize the data according to our UI structure
        const normalized = competitionsArr.map((comp, i) => {
          const id = comp.id || i;

          // Calculate duration in days
          let durationDays = 1;
          if (comp.duration) {
            durationDays = Math.ceil(comp.duration / 86400); // seconds to days
          } else if (comp.start && comp.end) {
            const start = new Date(comp.start);
            const end = new Date(comp.end);
            durationDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
          }

          // Format duration string
          let durationStr = "";
          if (comp.duration) {
            const hours = Math.floor(comp.duration / 3600);
            if (hours < 24) {
              durationStr = `${hours} hours`;
            } else {
              durationStr = `${Math.ceil(hours / 24)} days`;
            }
          } else {
            durationStr = `${durationDays} days`;
          }

          // Determine competition type based on platform or tags
          let compType = "Coding Challenge";
          const platformLower = (comp.platform || "").toLowerCase();
          const eventLower = (comp.title || "").toLowerCase();
          
          if (eventLower.includes("hackathon") || eventLower.includes("hack")) {
            compType = "Hackathon";
          } else if (eventLower.includes("ml") || eventLower.includes("machine learning") || eventLower.includes("ai")) {
            compType = "AI/ML Challenge";
          } else if (eventLower.includes("aptitude") || eventLower.includes("certification")) {
            compType = "Aptitude Challenge";
          }

          // Sources don't report difficulty
          const level = "All Levels";

          // Check if competition is open or closed
          const now = new Date();
          const endDate = comp.end ? new Date(comp.end) : null;
          const status = endDate && endDate < now ? "Closed" : "Open";

          // Random thumbnail
          const thumbnails = [
            "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=400",
            "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400",
            "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400",
            "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400",
            "https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?w=400",
            "https://images.unsplash.com/photo-1587620962725-abab7fe55159?w=400",
            "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400",
            "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=400",
            "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400",
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400",
            "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400",
            "https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=400",
          ];

          if (comp.isPosted) {
            return {
              id,
              title: comp.title,
              organizer: comp.platform,
              thumbnail: comp.coverImage || thumbnails[i % thumbnails.length],
              type: comp.category || compType,
              level: comp.level || "All Levels",
              participants: comp.clicks || 0,
              prize: Number(comp.prize) || 0,
              status,
              duration: durationStr,
              durationDays,
              deadline: comp.deadline || comp.end || comp.start,
              tags: comp.tags?.length ? comp.tags.slice(0, 3) : [comp.category || "Competition"],
              featured: Boolean(comp.featured),
              applyUrl: comp.url || "#",
              isPosted: true,
              postId: comp.postId,
            };
          }

          return {
            id,
            title: comp.title || comp.event || "Untitled Competition",
            organizer: comp.platform || comp.host || "Unknown Organizer",
            thumbnail: thumbnails[i % thumbnails.length],
            type: compType,
            level: level,
            // Only real numbers from the source (e.g. Kaggle team counts and rewards)
            participants: comp.participants ?? null,
            prize: Number(comp.prize) || 0,
            prizeText: comp.prizeText || null,
            status: status,
            duration: durationStr,
            durationDays: durationDays,
            deadline: comp.end || comp.start || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            tags: Array.isArray(comp.tags) && comp.tags.length > 0
              ? comp.tags.slice(0, 3)
              : [compType.split(" ")[0], "Competition"],
            featured: false,
            applyUrl: comp.url || comp.href || "#",
          };
        });

        setAllCompetitions(normalized);
      } catch (error) {
        console.error("Error fetching competitions:", error);
        setAllCompetitions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCompetitions();
  }, []);

  const activeFiltersCount =
    selectedFilters.type.length +
    selectedFilters.level.length +
    selectedFilters.duration.length +
    selectedFilters.prize.length +
    selectedFilters.status.length;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="mt-[3px]">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-600 via-cyan-600 to-sky-600 text-white py-12">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-6">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">
                Compete & Win Amazing Prizes
              </h2>
              <p className="text-lg text-blue-100">
                Join hackathons, coding challenges, and competitions from top
                companies
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2">
                <div className="flex-1 flex items-center px-4 py-2 bg-gray-50 rounded-xl">
                  <Search className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Search competitions, hackathons, challenges..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                </div>
                <button className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300">
                  Search Competitions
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
                  label: "Active Competitions",
                  value: allCompetitions.filter((c) => c.status === "Open")
                    .length,
                  icon: "🏆",
                },
                { label: "Total Participants", value: "500K+", icon: "👥" },
                { label: "Prize Pool", value: "₹10Cr+", icon: "💰" },
                { label: "Winners", value: "25K+", icon: "⭐" },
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
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="space-y-5">
                    {/* Type Filter */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Competition Type
                      </h4>
                      <div className="space-y-1.5">
                        {[
                          "Hackathon",
                          "Coding Challenge",
                          "AI/ML Challenge",
                          "Aptitude Challenge",
                        ].map((type) => (
                          <label
                            key={type}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-blue-600 rounded"
                              checked={selectedFilters.type.includes(type)}
                              onChange={() => handleFilterChange("type", type)}
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {type}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Level */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Difficulty Level
                      </h4>
                      <div className="space-y-1.5">
                        {["All Levels", "Beginner", "Intermediate", "Advanced"].map(
                          (level) => (
                            <label
                              key={level}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-blue-600 rounded"
                                checked={selectedFilters.level.includes(level)}
                                onChange={() =>
                                  handleFilterChange("level", level)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {level}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>

                    {/* Duration */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Duration
                      </h4>
                      <div className="space-y-1.5">
                        {["1-7 days", "7-30 days", "30+ days"].map((dur) => (
                          <label
                            key={dur}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-blue-600 rounded"
                              checked={selectedFilters.duration.includes(dur)}
                              onChange={() =>
                                handleFilterChange("duration", dur)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {dur}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Prize Money */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Prize Money
                      </h4>
                      <div className="space-y-1.5">
                        {["No Prize", "₹0-50K", "₹50K-2L", "₹2L+"].map(
                          (prize) => (
                            <label
                              key={prize}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-blue-600 rounded"
                                checked={selectedFilters.prize.includes(prize)}
                                onChange={() =>
                                  handleFilterChange("prize", prize)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {prize}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>

                    {/* Status */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Status
                      </h4>
                      <div className="space-y-1.5">
                        {["Open", "Closed"].map((status) => (
                          <label
                            key={status}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-blue-600 rounded"
                              checked={selectedFilters.status.includes(status)}
                              onChange={() =>
                                handleFilterChange("status", status)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {status}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Competitions List */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-bold text-gray-800">
                    All Competitions{" "}
                    <span className="text-gray-500 text-base font-normal">
                      ({filteredCompetitions.length} found)
                    </span>
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">Sort by:</span>
                    <select className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option>Deadline Soon</option>
                      <option>Prize: High to Low</option>
                      <option>Most Popular</option>
                      <option>Recently Added</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters Display */}
                {activeFiltersCount > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {selectedFilters.type.map((type) => (
                      <span
                        key={type}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {type}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("type", type)}
                        />
                      </span>
                    ))}
                    {selectedFilters.level.map((level) => (
                      <span
                        key={level}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {level}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("level", level)}
                        />
                      </span>
                    ))}
                    {selectedFilters.duration.map((dur) => (
                      <span
                        key={dur}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {dur}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("duration", dur)}
                        />
                      </span>
                    ))}
                    {selectedFilters.prize.map((prize) => (
                      <span
                        key={prize}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {prize}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("prize", prize)}
                        />
                      </span>
                    ))}
                    {selectedFilters.status.map((status) => (
                      <span
                        key={status}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {status}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("status", status)}
                        />
                      </span>
                    ))}
                  </div>
                )}

                {/* Competition Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-600 mb-3" />
                      <p className="text-gray-600">Loading competitions...</p>
                    </div>
                  ) : filteredCompetitions.length > 0 ? (
                    filteredCompetitions
                      .slice(0, visibleCount)
                      .map((comp) => (
                        <div key={comp.id} className="px-0 h-full">
                          <div className="h-full flex flex-col rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group border border-white/20 backdrop-blur-xl bg-gradient-to-br from-white/40 to-white/10 hover:from-blue-50/60 hover:to-cyan-50/60">
                            {/* Featured Ribbon */}
                            {comp.featured && (
                              <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-3 py-1.5 flex items-center justify-between">
                                <span className="text-xs font-semibold flex items-center">
                                  <Trophy
                                    className="w-3 h-3 mr-1"
                                    fill="currentColor"
                                  />
                                  Featured
                                </span>
                                <span className="text-xs">{comp.status}</span>
                              </div>
                            )}

                            {/* Thumbnail */}
                            <div className="relative h-40 overflow-hidden bg-gray-200">
                              <img
                                src={comp.thumbnail}
                                alt={comp.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                              <div className="absolute top-2 right-2">
                                <button
                                  onClick={() => toggleBookmark(comp.id)}
                                  className={`p-2 rounded-xl backdrop-blur-md transition-all ${
                                    bookmarked.includes(comp.id)
                                      ? "bg-blue-600 text-white"
                                      : "bg-white/80 text-gray-700 hover:bg-white"
                                  }`}
                                >
                                  <BookmarkPlus
                                    className="w-5 h-5"
                                    fill={
                                      bookmarked.includes(comp.id)
                                        ? "currentColor"
                                        : "none"
                                    }
                                  />
                                </button>
                              </div>
                              {(comp.prize > 0 || comp.prizeText) && (
                                <div className="absolute bottom-2 left-2 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                                  {comp.prize > 0 ? `₹${(comp.prize / 1000).toFixed(0)}K Prize` : comp.prizeText}
                                </div>
                              )}
                            </div>

                            {/* Card Body */}
                            <div className="p-5 flex flex-col gap-3 flex-1">
                              {/* Type Badge */}
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                                  {comp.type}
                                </span>
                                <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                                  {comp.level}
                                </span>
                              </div>

                              {/* Title */}
                              <h4 className="text-base font-bold text-gray-900 group-hover:text-blue-700 transition-colors line-clamp-2 min-h-[3rem]">
                                {comp.title}
                              </h4>

                              {/* Organizer */}
                              <p className="text-sm text-gray-600 flex items-center gap-1.5">
                                <span className="truncate">by {comp.organizer}</span>
                                {comp.isPosted && <HireHutBadge />}
                              </p>

                              {/* Competition Info */}
                              <div className="flex items-center gap-3 text-xs text-gray-600">
                                {comp.participants != null && (
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5" />
                                    {comp.participants.toLocaleString()}
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  {comp.duration}
                                </span>
                              </div>

                              {/* Deadline */}
                              <div className="flex items-center gap-1 text-xs text-gray-600">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>
                                  Deadline:{" "}
                                  {new Date(comp.deadline).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    }
                                  )}
                                </span>
                              </div>

                              {/* Tags */}
                              <div className="flex flex-wrap gap-2 mt-2">
                                {comp.tags.slice(0, 3).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>

                              {/* Prize & CTA - Footer */}
                              <div className="pt-3 mt-auto border-t border-gray-200 flex items-center justify-between">
                                <div>
                                  {comp.prize === 0 ? (
                                    <div className="text-sm font-bold text-gray-700">
                                      No Prize Money
                                    </div>
                                  ) : (
                                    <div className="flex flex-col">
                                      <span className="text-xs text-gray-500">
                                        Prize Pool
                                      </span>
                                      <span className="text-lg font-bold text-gray-900">
                                        ₹{(comp.prize / 1000).toFixed(0)}K
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <button
                                  onClick={() => {
                                    if (comp.status !== "Closed") trackPostClick(comp);
                                    if (
                                      comp.applyUrl &&
                                      comp.applyUrl !== "#"
                                    ) {
                                      window.open(comp.applyUrl, "_blank");
                                    }
                                  }}
                                  className={`px-5 py-2 bg-gradient-to-r ${
                                    comp.status === "Closed"
                                      ? "from-gray-400 to-gray-500 cursor-not-allowed"
                                      : "from-blue-600 to-cyan-600"
                                  } text-white rounded-xl text-sm font-semibold hover:scale-[1.03] active:scale-95 transition-all shadow-md`}
                                  disabled={comp.status === "Closed"}
                                >
                                  {comp.status === "Closed"
                                    ? "Closed"
                                    : "Register Now"}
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
                        No competitions found
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Try adjusting your filters or search query
                      </p>
                      <button
                        onClick={clearAllFilters}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Clear All Filters
                      </button>
                    </div>
                  )}
                </div>

                {/* Load More */}
                {visibleCount < filteredCompetitions.length && (
                  <div className="text-center mt-6">
                    <button
                      onClick={handleLoadMore}
                      className="px-6 py-2.5 bg-white text-blue-600 border-2 border-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-all duration-300 flex items-center mx-auto text-sm"
                    >
                      Load More Competitions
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