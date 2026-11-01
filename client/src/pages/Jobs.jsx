import React, { useState, useMemo, useEffect } from "react";
import {
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  Search,
  Filter,
  BookmarkPlus,
  TrendingUp,
  Star,
  ChevronDown,
  X,
  Building2,
  Users,
  Award,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { trackPostClick } from "@/lib/auth";
import { formatLPA } from "../components/studio/postTypes";
import HireHutBadge from "../components/HireHutBadge";
import RegionTabs, { regionOf } from "../components/RegionTabs";

const CITY_ALIASES = { Bangalore: ["bangalore", "bengaluru"], Delhi: ["delhi", "noida", "gurgaon", "gurugram"] };
const matchesCity = (location, city) =>
  (CITY_ALIASES[city] || [city.toLowerCase()]).some((c) => (location || "").toLowerCase().includes(c));

export default function JobsPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    location: [],
    type: [],
    experience: [],
    salary: [],
    category: "",
  });
  const [bookmarked, setBookmarked] = useState([]);
  const [visibleCount, setVisibleCount] = useState(15);
  const [loading, setLoading] = useState(false);
  const [region, setRegion] = useState("All");
  const [allJobs, setAllJobs] = useState([]);

  const categories = [
    { name: "Tech", count: 1247, icon: "💻" },
    { name: "Design", count: 432, icon: "🎨" },
    { name: "Marketing", count: 678, icon: "📢" },
    { name: "Finance", count: 345, icon: "💰" },
    { name: "Sales", count: 567, icon: "📈" },
    { name: "HR", count: 234, icon: "👥" },
  ];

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
      experience: [],
      salary: [],
      category: "",
    });
    setSearchQuery("");
    setLocationQuery("");
  };

  const handleLoadMore = () => {
    setVisibleCount(filteredJobs.length);
  };

  const realDomainRegex = /\.[a-z]{2,}$/;
  const regionCounts = useMemo(
    () => ({
      All: allJobs.length,
      India: allJobs.filter((j) => j.region === "India").length,
      International: allJobs.filter((j) => j.region === "International").length,
    }),
    [allJobs]
  );

  const filteredJobs = useMemo(() => {
    return allJobs.filter((job) => {
      if (region !== "All" && job.region !== region) return false;

      const title = job.title || "";
      const company = job.company || job.company_name || "";
      const tags = job.tags || [];
      const location = job.location || "Remote";
      const type = job.type || "";
      const experience = job.experience || "";
      const salary = job.salary || "";

      if (searchQuery) {
        const q = searchQuery.toLowerCase();

        const matchesTitle = title.toLowerCase().includes(q);
        const matchesCompany = company.toLowerCase().includes(q);
        const matchesTags = tags.some((tag) => tag?.toLowerCase().includes(q));

        if (!matchesTitle && !matchesCompany && !matchesTags) {
          return false;
        }
      }

      if (locationQuery) {
        const lq = locationQuery.toLowerCase();
        if (!location.toLowerCase().includes(lq)) {
          return false;
        }
      }

      if (selectedFilters.category) {
        if (job.category !== selectedFilters.category) return false;
      }

      if (selectedFilters.location.length > 0) {
        if (!selectedFilters.location.some((city) => matchesCity(location, city))) {
          return false;
        }
      }

      if (selectedFilters.type.length > 0) {
        if (!selectedFilters.type.includes(type)) {
          return false;
        }
      }

      if (selectedFilters.experience.length > 0) {
        const hasExperience = selectedFilters.experience.some((exp) => {
          if (exp === "0-2 years" && experience.includes("1-3")) return true;
          if (
            exp === "2-5 years" &&
            (experience.includes("2-4") ||
              experience.includes("2-5") ||
              experience.includes("3-5"))
          )
            return true;
          if (
            exp === "5+ years" &&
            (experience.includes("5-8") ||
              experience.includes("4-7") ||
              experience.includes("3-6"))
          )
            return true;

          return false;
        });

        if (!hasExperience) return false;
      }

      if (selectedFilters.salary.length > 0) {
        // Only Indian annual salaries can be bucketed into LPA ranges
        const salaryNum = job.salaryLPA;
        if (salaryNum == null) return false;

        const hasSalary = selectedFilters.salary.some((sal) => {
          if (sal === "₹0-10 LPA" && salaryNum <= 10) return true;
          if (sal === "₹10-20 LPA" && salaryNum > 10 && salaryNum <= 20)
            return true;
          if (sal === "₹20-30 LPA" && salaryNum > 20 && salaryNum <= 30)
            return true;
          if (sal === "₹30+ LPA" && salaryNum > 30) return true;
          return false;
        });

        if (!hasSalary) return false;
      }

      return true;
    });
  }, [allJobs, searchQuery, locationQuery, selectedFilters, region]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get("/jobs");

        let jobsArr = Array.isArray(res.data?.jobs)
          ? res.data.jobs
          : Array.isArray(res.data)
          ? res.data
          : res.data?.data || [];

        // ✅ PROPER NORMALIZATION (matching dashboard logic)
        const normalized = jobsArr.map((job, i) => {
          const id = job.guid || job.id || i;

          return {
            id,

            // Title (short)
            title: (job.title || "Untitled Job").slice(0, 60),

            // Company Name
            company: job.companyName || job.company || "Unknown Company",

            logo: job.companyLogo?.startsWith("http")
              ? job.companyLogo
              : realDomainRegex.test(job.companyWebsite || "")
              ? `https://logo.clearbit.com/${job.companyWebsite}`
              : null,

            // Location
            location: Array.isArray(job.locationRestrictions)
              ? job.locationRestrictions[0]
              : job.locationRestrictions || job.location || "Remote",

            // Type
            type: job.employmentType || "Full Time",

            // Description small trim
            shortDescription: job.description
              ? job.description.split(" ").slice(0, 12).join(" ") + "..."
              : "Exciting job opportunity!",

            // Salary
            salary: job.isPosted
              ? formatLPA(job.minSalary, job.maxSalary)
              : job.salaryText || "Not Disclosed",
            salaryLPA:
              (job.currency || "INR") === "INR" && (job.minSalary || job.maxSalary)
                ? (job.minSalary || job.maxSalary) / 100000
                : null,

            // Tags
            tags: Array.isArray(job.categories)
              ? job.categories.slice(0, 4)
              : [],

            // Experience from seniority
            experience: job.experience
              ? job.experience
              : job.seniority?.[0] === "Senior"
                ? "3-5 years"
                : job.seniority?.[0] === "Mid"
                ? "2-4 years"
                : job.seniority?.[0] === "Entry"
                ? "0-2 years"
                : "Not specified",

            verified: true,
            // Ribbon only for featured HireHut posts, never randomly
            trending: Boolean(job.isPosted && job.featured),
            postedTime: calculatePostedTime(job.pubDate),
            applicants: job.isPosted ? job.clicks || 0 : null,
            openings: job.isPosted ? job.openings || 1 : null,
            source: job.isPosted ? "HireHut" : job.source,
            region: regionOf(job, Array.isArray(job.locationRestrictions) ? job.locationRestrictions[0] : job.location),
            category: job.category,
            isPosted: job.isPosted,
            postId: job.postId,

            applyUrl: job.applicationLink || "#",
          };
        });

        setAllJobs(normalized);
      } catch (error) {
        console.error("Error fetching jobs:", error);
        // Fallback data
        setAllJobs([
          {
            id: 1,
            title: "Frontend Developer",
            company: "HireHut",
            logo: "https://cdn-icons-png.flaticon.com/512/5968/5968292.png",
            location: "Remote",
            type: "Full Time",
            experience: "2-4 years",
            salary: "₹10-18 LPA",
            tags: ["React", "TypeScript", "Tailwind"],
            category: "Tech",
            verified: true,
            trending: false,
            postedTime: "2 days ago",
            applicants: 156,
            openings: 3,
            applyUrl: "#",
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    // Helper function for posted time
    const calculatePostedTime = (timestamp) => {
      if (!timestamp) return "Recently";

      const posted = new Date(timestamp * 1000); // Unix timestamp to Date
      const now = new Date();
      const diffTime = Math.abs(now - posted);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "1 day ago";
      if (diffDays < 7) return `${diffDays} days ago`;
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
      return `${Math.floor(diffDays / 30)} months ago`;
    };

    fetchJobs();
  }, []);

  const handleApply = async (job) => {
    trackPostClick(job);
    if (job.applyUrl && job.applyUrl !== "#") {
      window.open(job.applyUrl, "_blank");
    }
  };

  const activeFiltersCount =
    selectedFilters.location.length +
    selectedFilters.type.length +
    selectedFilters.experience.length +
    selectedFilters.salary.length +
    (selectedFilters.category ? 1 : 0);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white py-12">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-6">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">
                Find Your Dream Job
              </h2>
              <p className="text-lg text-indigo-100">
                Discover thousands of opportunities from top companies across
                India
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2">
                <div className="flex-1 flex items-center px-4 py-2 bg-gray-50 rounded-xl">
                  <Search className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Search jobs, skills, companies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                </div>
                <div className="flex items-center px-4 py-2 bg-gray-50 rounded-xl md:w-64">
                  <MapPin className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Location"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                </div>
                <button className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300">
                  Search
                </button>
              </div>
              <div className="mt-4 flex justify-center">
                <RegionTabs id="jobs" value={region} onChange={setRegion} counts={regionCounts} />
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-6 lg:px-16">
          {/* Stats Section */}
          <div className="max-w-screen-2xl mx-auto -mt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                { label: "Active Jobs", value: allJobs.length, icon: "🎯" },
                { label: "Companies Hiring", value: "850+", icon: "🏢" },
                { label: "Job Seekers", value: "50K+", icon: "👥" },
                { label: "Jobs Filled", value: "15K+", icon: "⭐" },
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
              <TrendingUp className="w-5 h-5 mr-2 text-indigo-600" />
              Popular Categories
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {categories.map((cat, idx) => (
                <div
                  key={idx}
                  onClick={() => handleCategoryClick(cat.name)}
                  className={`bg-white rounded-xl p-4 shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer group hover:-translate-y-1 ${
                    selectedFilters.category === cat.name
                      ? 'ring-2 ring-indigo-500 bg-indigo-50'
                      : ''
                  }`}
                >
                  <div className="text-3xl mb-2">{cat.icon}</div>
                  <div
                    className={`font-semibold text-sm mb-1 transition-colors ${
                      selectedFilters.category === cat.name
                        ? 'text-indigo-600'
                        : 'text-gray-800 group-hover:text-indigo-600'
                    }`}
                  >
                    {cat.name}
                  </div>
                  <div className="text-xs text-gray-500">{cat.count} jobs</div>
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
                        className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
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
                          "Delhi",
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
                              className="w-4 h-4 text-indigo-600 rounded"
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

                    {/* Job Type */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Job Type
                      </h4>
                      <div className="space-y-1.5">
                        {["Full Time", "Part Time", "Contract", "Remote"].map(
                          (type) => (
                            <label
                              key={type}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-indigo-600 rounded"
                                checked={selectedFilters.type.includes(type)}
                                onChange={() =>
                                  handleFilterChange("type", type)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {type}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>

                    {/* Experience */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Experience
                      </h4>
                      <div className="space-y-1.5">
                        {["0-2 years", "2-5 years", "5+ years"].map((exp) => (
                          <label
                            key={exp}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-indigo-600 rounded"
                              checked={selectedFilters.experience.includes(exp)}
                              onChange={() =>
                                handleFilterChange("experience", exp)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {exp}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Salary */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Annual Salary
                      </h4>
                      <div className="space-y-1.5">
                        {[
                          "₹0-10 LPA",
                          "₹10-20 LPA",
                          "₹20-30 LPA",
                          "₹30+ LPA",
                        ].map((sal) => (
                          <label
                            key={sal}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-indigo-600 rounded"
                              checked={selectedFilters.salary.includes(sal)}
                              onChange={() => handleFilterChange("salary", sal)}
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {sal}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Jobs List */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-bold text-gray-800">
                    {selectedFilters.category || "All Jobs"}{" "}
                    <span className="text-gray-500 text-base font-normal">
                      ({filteredJobs.length} found)
                    </span>
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">Sort by:</span>
                    <select className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                      <option>Relevance</option>
                      <option>Latest</option>
                      <option>Salary: High to Low</option>
                      <option>Salary: Low to High</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters Display */}
                {activeFiltersCount > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {selectedFilters.category && (
                      <span className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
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
                        className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm"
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
                        className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm"
                      >
                        {type}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("type", type)}
                        />
                      </span>
                    ))}
                    {selectedFilters.experience.map((exp) => (
                      <span
                        key={exp}
                        className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm"
                      >
                        {exp}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("experience", exp)}
                        />
                      </span>
                    ))}
                    {selectedFilters.salary.map((sal) => (
                      <span
                        key={sal}
                        className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm"
                      >
                        {sal}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("salary", sal)}
                        />
                      </span>
                    ))}
                  </div>
                )}

                {/* Jobs Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-indigo-600 mb-3" />
                      <p className="text-gray-600">Fetching jobs...</p>
                    </div>
                  ) : filteredJobs.length > 0 ? (
                    filteredJobs.slice(0, visibleCount).map((job) => (
                      <div key={job.id} className="px-0 h-full">
                        <div className="h-full flex flex-col rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group border border-white/20 backdrop-blur-xl bg-gradient-to-br from-white/40 to-white/10 hover:from-indigo-50/60 hover:to-purple-50/60">
                          {/* Featured Ribbon */}
                          {job.trending && (
                            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-3 py-1.5 flex items-center justify-between">
                              <span className="text-xs font-semibold flex items-center">
                                <Star
                                  className="w-3 h-3 mr-1"
                                  fill="currentColor"
                                />
                                Trending
                              </span>
                              <span className="text-xs">Actively Hiring</span>
                            </div>
                          )}

                          {/* Card Body */}
                          <div className="p-5 flex flex-col gap-3 flex-1">
                            {/* Top Section */}
                            <div className="flex justify-between gap-3">
                              <div className="flex gap-3 flex-1 min-w-0">
                                <div className="w-14 h-14 bg-white/70 rounded-xl shadow flex items-center justify-center overflow-hidden rounded-xl">
                                  {job.logo ? (
                                    <img
                                      src={job.logo}
                                      alt={job.company}
                                      className="w-full h-full object-contain"
                                    />
                                  ) : (
                                    <Briefcase className="w-7 h-7 text-gray-500" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <h4 className="text-lg font-bold text-gray-900 group-hover:text-indigo-700 transition-colors truncate">
                                    {job.title}
                                  </h4>
                                  <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                                    {job.company || job.company_name}
                                    {job.verified && (
                                      <span className="text-green-500 text-xs">
                                        ✓
                                      </span>
                                    )}
                                    {job.isPosted && <HireHutBadge />}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-600">
                                    <span className="flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />
                                      {job.location || "Remote"}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Briefcase className="w-3 h-3" />
                                      {job.type}
                                    </span>
                                  </div>
                                  {!job.isPosted && job.source && (
                                    <p className="mt-1 text-[11px] text-gray-400">
                                      via {job.source} · {job.postedTime}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <button
                                onClick={() => toggleBookmark(job.id)}
                                className={`p-2 rounded-xl transition-all ${
                                  bookmarked.includes(job.id)
                                    ? "bg-indigo-100 text-indigo-600"
                                    : "bg-white/50 text-gray-400 hover:bg-gray-200"
                                }`}
                              >
                                <BookmarkPlus
                                  className="w-5 h-5"
                                  fill={
                                    bookmarked.includes(job.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                            </div>

                            {/* Tags (kept inside body so spacing is considered for height) */}
                            <div className="flex flex-wrap gap-2 mt-2">
                              {Array.isArray(job.tags) &&
                                job.tags.slice(0, 2).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium shadow-sm"
                                  >
                                    {tag}
                                  </span>
                                ))}

                              {Array.isArray(job.tags) &&
                                job.tags.length > 3 && (
                                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
                                    +{job.tags.length - 3}
                                  </span>
                                )}
                            </div>

                            {/* Bottom Section (mt-auto pushes footer to bottom so cards equalize) */}
                            <div className="pt-3 mt-auto border-t border-gray-200 flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div>
                                  <div className="text-sm font-semibold text-gray-700">
                                    {job.experience}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Experience
                                  </div>
                                </div>

                                {!job.salary === "Not Disclosed" ?
                                  (<div className="h-6 w-[0px] bg-gray-300"></div>) :
                                  null }

                                <div>
                                  <div
                                    className={`${
                                      job.salary === "Not Disclosed" ||
                                      !job.salary
                                        ? "text-sm"
                                        : "text-lg"
                                    } font-bold text-gray-900`}
                                  >
                                    {job.salary}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Salary
                                  </div>
                                </div>
                              </div>

                              <button
                                onClick={() => handleApply(job)}
                                className="px-5 py-2 mr-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl text-sm font-semibold hover:scale-[1.03] active:scale-95 transition-all shadow-md"
                              >
                                Apply Now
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
                        No jobs found
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Try adjusting your filters or search query
                      </p>
                      <button
                        onClick={clearAllFilters}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                      >
                        Clear All Filters
                      </button>
                    </div>
                  )}
                </div>

                {/* Load More */}
                {visibleCount < filteredJobs.length && (
                  <div className="text-center mt-6">
                    <button
                      onClick={handleLoadMore}
                      className="px-6 py-2.5 bg-white text-indigo-600 border-2 border-indigo-600 rounded-lg font-semibold hover:bg-indigo-50 transition-all duration-300 flex items-center mx-auto text-sm"
                    >
                      Load More Jobs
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
