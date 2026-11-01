import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  MapPin,
  Briefcase,
  Clock,
  DollarSign,
  Filter,
  BookmarkPlus,
  TrendingUp,
  Star,
  ChevronDown,
  X,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { trackPostClick } from "@/lib/auth";
import HireHutBadge from "../components/HireHutBadge";
import RegionTabs, { regionOf } from "../components/RegionTabs";

const CITY_ALIASES = { Bangalore: ["bangalore", "bengaluru"], Delhi: ["delhi", "noida", "gurgaon", "gurugram"] };
const matchesCity = (location, city) =>
  (CITY_ALIASES[city] || [city.toLowerCase()]).some((c) => (location || "").toLowerCase().includes(c));

export default function InternshipsPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState({
    location: [],
    type: [],
    duration: [],
    stipend: [],
    category: "",
  });
  const [bookmarked, setBookmarked] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(15);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState("All");
  const [allInternships, setAllInternships] = useState([]);

  const toggleBookmark = (id) => {
    setBookmarked((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const categories = [
    { name: "Software Development", count: 1247, icon: "💻" },
    { name: "Data Science", count: 892, icon: "📊" },
    { name: "Product Management", count: 543, icon: "📱" },
    { name: "Marketing", count: 678, icon: "📢" },
    { name: "Design", count: 432, icon: "🎨" },
    { name: "Business Analytics", count: 567, icon: "📈" },
  ];

  const handleFilterChange = (filterType, value) => {
    setSelectedFilters((prev) => {
      const currentFilters = prev[filterType];
      const newFilters = currentFilters.includes(value)
        ? currentFilters.filter((item) => item !== value)
        : [...currentFilters, value];
      return { ...prev, [filterType]: newFilters };
    });
  };

  const handleLoadMore = () => {
    setVisibleCount(filteredInternships.length);
  };

  const handleCategoryClick = (categoryName) => {
    setSelectedFilters((prev) => ({
      ...prev,
      category: prev.category === categoryName ? "" : categoryName,
    }));
  };

  const clearAllFilters = () => {
    setSelectedFilters({
      location: [],
      type: [],
      duration: [],
      stipend: [],
      category: "",
    });
    setSearchQuery("");
    setLocationQuery("");
  };

  const handleApply = async (internship) => {
    trackPostClick(internship);
    if (internship.applyUrl && internship.applyUrl !== "#") {
      window.open(internship.applyUrl, "_blank");
    }

    try {
      await axiosInstance.post("/internships/apply", {
        internshipId: internship.id,
        internshipTitle: internship.role,
        company: internship.company,
        applyUrl: internship.applyUrl,
      });
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    }
  };

  const regionCounts = useMemo(
    () => ({
      All: allInternships.length,
      India: allInternships.filter((i) => i.region === "India").length,
      International: allInternships.filter((i) => i.region === "International").length,
    }),
    [allInternships]
  );

  const filteredInternships = useMemo(() => {
    return allInternships.filter((internship) => {
      if (region !== "All" && internship.region !== region) return false;

      // Search query filter
      if (
        searchQuery &&
        !internship.role.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !internship.company.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !internship.tags.some((tag) =>
          tag.toLowerCase().includes(searchQuery.toLowerCase())
        )
      ) {
        return false;
      }

      // Location filter
      if (
        locationQuery &&
        !internship.location.toLowerCase().includes(locationQuery.toLowerCase())
      ) {
        return false;
      }

      // Category filter
      if (
        selectedFilters.category &&
        internship.category !== selectedFilters.category
      ) {
        return false;
      }

      // Location checkbox filter
      if (
        selectedFilters.location.length > 0 &&
        !selectedFilters.location.some((city) => matchesCity(internship.location, city))
      ) {
        return false;
      }

      // Work type filter
      if (
        selectedFilters.type.length > 0 &&
        !selectedFilters.type.includes(internship.type)
      ) {
        return false;
      }

      // Duration filter
      if (selectedFilters.duration.length > 0) {
        const hasDuration = selectedFilters.duration.some((dur) => {
          if (dur === "0-3 months" && internship.duration.includes("3 months"))
            return true;
          if (
            dur === "3-6 months" &&
            (internship.duration.includes("3-6 months") ||
              internship.duration.includes("4 months") ||
              internship.duration.includes("5 months") ||
              internship.duration.includes("6 months"))
          )
            return true;
          if (dur === "6+ months" && internship.duration.includes("6 months"))
            return true;
          return false;
        });
        if (!hasDuration) return false;
      }

      // Stipend filter
      if (selectedFilters.stipend.length > 0) {
        const hasStipend = selectedFilters.stipend.some((stip) => {
          if (stip === "₹0-20K" && internship.stipend <= 20000) return true;
          if (
            stip === "₹20K-40K" &&
            internship.stipend > 20000 &&
            internship.stipend <= 40000
          )
            return true;
          if (
            stip === "₹40K-60K" &&
            internship.stipend > 40000 &&
            internship.stipend <= 60000
          )
            return true;
          if (stip === "₹60K+" && internship.stipend > 60000) return true;
          return false;
        });
        if (!hasStipend) return false;
      }

      return true;
    });
  }, [allInternships, searchQuery, locationQuery, selectedFilters, region]);

  const activeFiltersCount =
    selectedFilters.location.length +
    selectedFilters.type.length +
    selectedFilters.duration.length +
    selectedFilters.stipend.length +
    (selectedFilters.category ? 1 : 0);

  useEffect(() => {
    const fetchInternships = async () => {
      +setLoading(true);
      try {
        const res = await axiosInstance.get("/internships");
        if (res.data && res.data.success) {
          setAllInternships(res.data.data.map((i) => ({ ...i, region: regionOf(i, i.location) })));
        } else {
          console.warn("Unexpected data format", res.data);
          setAllInternships([]);
        }
      } catch (error) {
        console.error("Error fetching internships:", error);
        setAllInternships([]);
      } finally {
        +setLoading(false);
      }
    };
    fetchInternships();
  }, []);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-12"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />
        {/* ✅ HERO SECTION — UNCHANGED (NO MARGINS) */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-12">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-6">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">
                Find Your Dream Internship
              </h2>
              <p className="text-lg text-blue-100">
                1000+ opportunities from top companies waiting for you
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2">
                <div className="flex-1 flex items-center px-4 py-2 bg-gray-50 rounded-xl">
                  <Search className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Search by role, company, or skills..."
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center px-4 py-2 bg-gray-50 rounded-xl md:w-64">
                  <MapPin className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Location"
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                  />
                </div>
                <button className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300">
                  Search
                </button>
              </div>
              <div className="mt-4 flex justify-center">
                <RegionTabs id="internships" value={region} onChange={setRegion} counts={regionCounts} />
              </div>
            </div>
          </div>
        </div>

        {/* ✅ APPLY MARGINS FROM HERE DOWN */}
        <div className="px-6 sm:px-6 lg:px-16">
          {/* Stats Section */}
          <div className="max-w-screen-2xl mx-auto -mt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                {
                  label: "Live Internships",
                  value: allInternships.length,
                  icon: "🎯",
                },
                { label: "Companies Hiring", value: "650+", icon: "🏢" },
                { label: "Applications", value: "12.5K", icon: "📝" },
                { label: "Success Rate", value: "87%", icon: "⭐" },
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

          {/* Categories */}
          {/* <div className="max-w-screen-2xl mx-auto mb-8">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
              Popular Categories
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {categories.map((cat, idx) => (
                <div
                  key={idx}
                  onClick={() => handleCategoryClick(cat.name)}
                  className={`bg-white rounded-xl p-4 shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer group hover:-translate-y-1 ${
                    selectedFilters.category === cat.name
                      ? "ring-2 ring-blue-500 bg-blue-50"
                      : ""
                  }`}
                >
                  <div className="text-3xl mb-2">{cat.icon}</div>
                  <div
                    className={`font-semibold text-sm mb-1 transition-colors ${
                      selectedFilters.category === cat.name
                        ? "text-blue-600"
                        : "text-gray-800 group-hover:text-blue-600"
                    }`}
                  >
                    {cat.name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {cat.count} openings
                  </div>
                </div>
              ))}
            </div>
          </div> */}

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
                    {/* Location Filter */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Location
                      </h4>
                      <div className="space-y-1.5">
                        {[
                          "Bangalore",
                          "Mumbai",
                          "Delhi/NCR",
                          "Hyderabad",
                          "Pune",
                          "Remote",
                        ].map((loc) => (
                          <label
                            key={loc}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-blue-600 rounded"
                              checked={selectedFilters.location.includes(loc)}
                              onChange={() =>
                                handleFilterChange("location", loc)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {loc}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Work Type */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Work Type
                      </h4>
                      <div className="space-y-1.5">
                        {["In-office", "Remote", "Hybrid"].map((type) => (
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

                    {/* Duration */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Duration
                      </h4>
                      <div className="space-y-1.5">
                        {["0-3 months", "3-6 months", "6+ months"].map(
                          (dur) => (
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
                          )
                        )}
                      </div>
                    </div>

                    {/* Stipend */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Monthly Stipend
                      </h4>
                      <div className="space-y-1.5">
                        {["₹0-20K", "₹20K-40K", "₹40K-60K", "₹60K+"].map(
                          (stip) => (
                            <label
                              key={stip}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-blue-600 rounded"
                                checked={selectedFilters.stipend.includes(stip)}
                                onChange={() =>
                                  handleFilterChange("stipend", stip)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {stip}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Internships List */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-bold text-gray-800">
                    {selectedFilters.category || "All Internships"}{" "}
                    <span className="text-gray-500 text-base font-normal">
                      ({filteredInternships.length} found)
                    </span>
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">Sort by:</span>
                    <select className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option>Relevance</option>
                      <option>Latest</option>
                      <option>Stipend: High to Low</option>
                      <option>Stipend: Low to High</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters Display */}
                {activeFiltersCount > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {selectedFilters.category && (
                      <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                        {selectedFilters.category}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() =>
                            setSelectedFilters((prev) => ({
                              ...prev,
                              category: "",
                            }))
                          }
                        />
                      </span>
                    )}
                    {selectedFilters.location.map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {loc}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("location", loc)}
                        />
                      </span>
                    ))}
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
                    {selectedFilters.stipend.map((stip) => (
                      <span
                        key={stip}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {stip}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("stipend", stip)}
                        />
                      </span>
                    ))}
                  </div>
                )}

                {/* Internships Cards */}
                {/* ensure grid items stretch and cards fill available height */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-12 mt-16">
                      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-600 mb-3" />
                      <p className="text-gray-600">Fetching internships...</p>
                    </div>
                  ) : filteredInternships.length > 0 ? (
                    filteredInternships
                      .slice(0, visibleCount)
                      .map((internship) => (
                        <div key={internship.id} className="px-0 h-full">
                          <div
                            className={`h-full flex flex-col rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group 
    border border-white/20 backdrop-blur-xl 
    bg-gradient-to-br from-white/40 to-white/10 
    hover:from-blue-50/60 hover:to-purple-50/60`}
                          >
                            {/* Featured Ribbon */}
                            {internship.featured && (
                              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 py-1.5 flex items-center justify-between">
                                <span className="text-xs font-semibold flex items-center">
                                  <Star
                                    className="w-3 h-3 mr-1"
                                    fill="currentColor"
                                  />
                                  Featured
                                </span>
                                <span className="text-xs">Actively Hiring</span>
                              </div>
                            )}

                            {/* CARD BODY */}
                            <div className="p-5 flex flex-col gap-3 flex-1">
                              {/* TOP SECTION */}
                              <div className="flex justify-between gap-3">
                                {/* Logo + Text */}
                                <div className="flex gap-3 flex-1 min-w-0">
                                  <div className="w-14 h-14 bg-white/70 rounded-xl shadow flex items-center justify-center p-2">
                                    <img
                                      src={internship.logo}
                                      alt={internship.company}
                                      className="w-full h-full object-contain"
                                    />
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <h4 className="text-lg font-bold text-gray-900 group-hover:text-blue-700 transition-colors truncate">
                                      {internship.role}
                                    </h4>

                                    <p className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                                      <span className="truncate">{internship.company}</span>
                                      {internship.isPosted && <HireHutBadge />}
                                    </p>

                                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-600">
                                      <span className="flex items-center gap-1">
                                        <MapPin className="w-3 h-3" />
                                        {internship.location}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Briefcase className="w-3 h-3" />
                                        {internship.type}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Bookmark */}
                                <button
                                  onClick={() => toggleBookmark(internship.id)}
                                  className={`p-2 rounded-xl transition-all ${
                                    bookmarked.includes(internship.id)
                                      ? "bg-blue-100 text-blue-600"
                                      : "bg-white/50 text-gray-400 hover:bg-gray-200"
                                  }`}
                                >
                                  <BookmarkPlus
                                    className="w-5 h-5"
                                    fill={
                                      bookmarked.includes(internship.id)
                                        ? "currentColor"
                                        : "none"
                                    }
                                  />
                                </button>
                              </div>

                              {/* TAGS */}
                              <div className="flex flex-wrap gap-2">
                                {internship.tags.slice(0, 3).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium shadow-sm"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>

                              {/* BOTTOM */}
                              <div className="pt-3 mt-auto border-t border-gray-200 flex items-center justify-between">
                                {/* Stipend & Stats */}
                                <div className="flex items-center gap-4">
                                  <div>
                                    <div className={`${internship.stipend || internship.stipendText ? "text-lg" : "text-sm"} font-bold text-gray-800`}>
                                      {internship.stipend
                                        ? `₹${(internship.stipend / 1000).toFixed(0)}K`
                                        : internship.stipendText || "Not disclosed"}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {internship.stipend ? "/month" : "Stipend"}
                                    </div>
                                  </div>

                                  {/* Only HireHut posts have real applicant/opening counts */}
                                  {internship.openings != null ? (
                                    <>
                                      <div className="h-6 w-px bg-gray-300"></div>
                                      <div>
                                        <div className="text-xs font-semibold text-gray-700">
                                          {internship.applicants} applied
                                        </div>
                                        <div className="text-xs text-gray-500">
                                          {internship.openings} openings
                                        </div>
                                      </div>
                                    </>
                                  ) : (
                                    internship.source && (
                                      <div className="text-[11px] text-gray-400 leading-tight">
                                        via {internship.source}
                                        <br />
                                        {new Date(internship.postedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                      </div>
                                    )
                                  )}
                                </div>

                                {/* APPLY BUTTON */}
                                <button
                                  onClick={() => handleApply(internship)}
                                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl 
          text-sm font-semibold hover:scale-[1.03] active:scale-95 transition-all shadow-md"
                                >
                                  Apply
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
                        No internships found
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
                {visibleCount < filteredInternships.length && (
                  <div className="text-center mt-6">
                    <button
                      onClick={handleLoadMore}
                      className="px-6 py-2.5 bg-white text-blue-600 border-2 border-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-all duration-300 flex items-center mx-auto text-sm"
                    >
                      Load More Internships
                      <ChevronDown className="w-4 h-4 ml-2" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
