import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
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
  PlayCircle,
  BarChart,
  Zap,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { trackPostClick } from "@/lib/auth";
import HireHutBadge from "../components/HireHutBadge";

export default function CoursesPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    category: [],
    level: [],
    duration: [],
    price: [],
    language: [],
  });
  const [bookmarked, setBookmarked] = useState([]);
  const [visibleCount, setVisibleCount] = useState(15);
  const [loading, setLoading] = useState(false);
  const [allCourses, setAllCourses] = useState([]);

  const categories = [
    { name: "Programming", count: 1847, icon: "💻" },
    { name: "Design", count: 932, icon: "🎨" },
    { name: "Business", count: 1278, icon: "💼" },
    { name: "Data Science", count: 845, icon: "📊" },
    { name: "Marketing", count: 667, icon: "📢" },
    { name: "Photography", count: 434, icon: "📸" },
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

  const clearAllFilters = () => {
    setSelectedFilters({
      category: [],
      level: [],
      duration: [],
      price: [],
      language: [],
    });
    setSearchQuery("");
  };

  const handleLoadMore = () => {
    setVisibleCount(filteredCourses.length);
  };

  const filteredCourses = useMemo(() => {
    return allCourses.filter((course) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = course.title.toLowerCase().includes(q);
        const matchesInstructor = course.instructor.toLowerCase().includes(q);
        const matchesTags = course.tags.some((tag) =>
          tag.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesInstructor && !matchesTags) return false;
      }

      if (
        selectedFilters.category.length > 0 &&
        !selectedFilters.category.includes(course.category)
      ) {
        return false;
      }

      if (
        selectedFilters.level.length > 0 &&
        !selectedFilters.level.includes(course.level)
      ) {
        return false;
      }

      if (
        selectedFilters.duration.length > 0 &&
        !selectedFilters.duration.some((dur) => {
          if (dur === "0-5 hours" && course.durationHours <= 5) return true;
          if (
            dur === "5-15 hours" &&
            course.durationHours > 5 &&
            course.durationHours <= 15
          )
            return true;
          if (dur === "15+ hours" && course.durationHours > 15) return true;
          return false;
        })
      ) {
        return false;
      }

      if (
        selectedFilters.price.length > 0 &&
        !selectedFilters.price.some((price) => {
          if (price === "Free" && course.price === 0) return true;
          if (price === "₹0-999" && course.price > 0 && course.price < 1000)
            return true;
          if (
            price === "₹1000-2999" &&
            course.price >= 1000 &&
            course.price < 3000
          )
            return true;
          if (price === "₹3000+" && course.price >= 3000) return true;
          return false;
        })
      ) {
        return false;
      }

      if (
        selectedFilters.language.length > 0 &&
        !selectedFilters.language.includes(course.language)
      ) {
        return false;
      }

      return true;
    });
  }, [allCourses, searchQuery, selectedFilters]);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get("/courses");

        // Extract courses array from response
        let coursesArr = Array.isArray(res.data?.courses)
          ? res.data.courses
          : Array.isArray(res.data)
          ? res.data
          : res.data?.data || [];

        // Normalize the data according to our UI structure
        const normalized = coursesArr.map((course, i) => {
          const id = course.id || course.sku || i;

          // Parse org_price properly - handle string prices like "$9.99" or "Free"
          let coursePrice = 0;

          if (course.org_price) {
            const priceStr = String(course.org_price).toLowerCase();
            if (priceStr === "free" || priceStr === "0") {
              coursePrice = 0;
            } else {
              // Remove currency symbols and parse
              const cleanPrice = priceStr.replace(/[^0-9.]/g, "");
              const usdPrice = parseFloat(cleanPrice) || 0;
              // Convert USD to INR (approximate rate 1 USD = 83 INR)
              coursePrice = Math.round(usdPrice * 83);
            }
          }

          // Extract duration hours from duration field
          let durationHours = 
            course.duration || 
            Math.floor(Math.random() * 40) + 10;

          // Posted on HireHut: use the real values instead of placeholder stats
          if (course.isPosted) {
            const hours = Number(course.duration) || 0;
            return {
              id,
              title: course.title,
              instructor: course.platform,
              thumbnail: course.pic || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400",
              rating: 0,
              reviews: 0,
              students: course.clicks || 0,
              price: Number(course.price) || 0,
              originalPrice: null,
              category: course.category || "General",
              level: course.level || "All Levels",
              duration: hours ? `${hours} hours` : "Self-paced",
              durationHours: hours,
              tags: course.tags?.length ? course.tags : [course.category || "Course"],
              bestseller: Boolean(course.featured),
              language: course.language || "English",
              lastUpdated: new Date(course.savedtime).toLocaleDateString("en-US", { month: "long", year: "numeric" }),
              lectures: 0,
              applyUrl: course.coupon || "#",
              isPosted: true,
              postId: course.postId,
            };
          }

          return {
            id,
            title: course.title || "Untitled Course",
            instructor: course.platform || "Udemy",
            thumbnail: course.pic || `https://images.unsplash.com/photo-${Math.floor(Math.random() * 1000000000000)}?w=400`,
            rating: course.rating || 4.5,
            reviews: Math.floor(Math.random() * 50000) + 5000,
            students: Math.floor(Math.random() * 300000) + 20000,
            price: coursePrice,
            originalPrice: null, // No original price in this API
            category: course.category || "General",
            level: ["Beginner", "Intermediate", "Advanced"][Math.floor(Math.random() * 3)],
            duration: `${durationHours} hours`,
            durationHours: durationHours,
            tags: course.category ? [course.category] : ["Course"],
            bestseller: Math.random() > 0.7,
            language: course.language || "English",
            lastUpdated: course.savedtime 
              ? new Date(course.savedtime).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
              : "Recently",
            lectures: Math.floor(Math.random() * 200) + 30,
            applyUrl: course.coupon || "#",
          };
        });

        setAllCourses(normalized);
      } catch (error) {
        console.error("Error fetching courses:", error);
        // Fallback data in case of error
        setAllCourses([
          {
            id: 1,
            title: "Complete Web Development Bootcamp 2024",
            instructor: "Udemy",
            thumbnail:
              "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400",
            rating: 4.7,
            reviews: 234567,
            students: 890234,
            price: 829,
            originalPrice: null,
            category: "IT & Software",
            level: "Beginner",
            duration: "52 hours",
            durationHours: 52,
            tags: ["IT & Software"],
            bestseller: true,
            language: "English",
            lastUpdated: "November 2024",
            lectures: 342,
            applyUrl: "#",
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const activeFiltersCount =
    selectedFilters.category.length +
    selectedFilters.level.length +
    selectedFilters.duration.length +
    selectedFilters.price.length +
    selectedFilters.language.length;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        {/* Hero Section */}
        <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white py-12">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-6">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">
                Learn & Upskill with Expert Courses
              </h2>
              <p className="text-lg text-purple-100">
                Explore thousands of courses from industry experts and boost
                your career
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2">
                <div className="flex-1 flex items-center px-4 py-2 bg-gray-50 rounded-xl">
                  <Search className="w-5 h-5 text-gray-400 mr-3" />
                  <input
                    type="text"
                    placeholder="Search courses, skills, instructors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                </div>
                <button className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300">
                  Search Courses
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
                { label: "Total Courses", value: allCourses.length, icon: "📚" },
                { label: "Expert Instructors", value: "2,500+", icon: "👨‍🏫" },
                { label: "Active Learners", value: "1.2M+", icon: "👥" },
                { label: "Certificates Issued", value: "850K+", icon: "🎓" },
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
                        className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="space-y-5">
                    {/* Category Filter */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Category
                      </h4>
                      <div className="space-y-1.5">
                        {[
                          "Programming",
                          "Design",
                          "Business",
                          "Data Science",
                          "Marketing",
                          "Photography",
                        ].map((cat) => (
                          <label
                            key={cat}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-purple-600 rounded"
                              checked={selectedFilters.category.includes(cat)}
                              onChange={() =>
                                handleFilterChange("category", cat)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {cat}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Level */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Level
                      </h4>
                      <div className="space-y-1.5">
                        {["Beginner", "Intermediate", "Advanced"].map(
                          (level) => (
                            <label
                              key={level}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-purple-600 rounded"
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
                        {["0-5 hours", "5-15 hours", "15+ hours"].map((dur) => (
                          <label
                            key={dur}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-purple-600 rounded"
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

                    {/* Price */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Price
                      </h4>
                      <div className="space-y-1.5">
                        {["Free", "₹0-999", "₹1000-2999", "₹3000+"].map(
                          (price) => (
                            <label
                              key={price}
                              className="flex items-center cursor-pointer group"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 text-purple-600 rounded"
                                checked={selectedFilters.price.includes(price)}
                                onChange={() =>
                                  handleFilterChange("price", price)
                                }
                              />
                              <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                                {price}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>

                    {/* Language */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                        Language
                      </h4>
                      <div className="space-y-1.5">
                        {["English", "Hindi", "Spanish"].map((lang) => (
                          <label
                            key={lang}
                            className="flex items-center cursor-pointer group"
                          >
                            <input
                              type="checkbox"
                              className="w-4 h-4 text-purple-600 rounded"
                              checked={selectedFilters.language.includes(lang)}
                              onChange={() =>
                                handleFilterChange("language", lang)
                              }
                            />
                            <span className="ml-2 text-sm text-gray-600 group-hover:text-gray-800">
                              {lang}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Courses List */}
              <div className="flex-1">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-bold text-gray-800">
                    All Courses{" "}
                    <span className="text-gray-500 text-base font-normal">
                      ({filteredCourses.length} found)
                    </span>
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">Sort by:</span>
                    <select className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500">
                      <option>Most Popular</option>
                      <option>Highest Rated</option>
                      <option>Price: Low to High</option>
                      <option>Price: High to Low</option>
                      <option>Newest</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters Display */}
                {activeFiltersCount > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {selectedFilters.category.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                      >
                        {cat}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("category", cat)}
                        />
                      </span>
                    ))}
                    {selectedFilters.level.map((level) => (
                      <span
                        key={level}
                        className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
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
                        className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                      >
                        {dur}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("duration", dur)}
                        />
                      </span>
                    ))}
                    {selectedFilters.price.map((price) => (
                      <span
                        key={price}
                        className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                      >
                        {price}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("price", price)}
                        />
                      </span>
                    ))}
                    {selectedFilters.language.map((lang) => (
                      <span
                        key={lang}
                        className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                      >
                        {lang}
                        <X
                          className="w-4 h-4 ml-1 cursor-pointer"
                          onClick={() => handleFilterChange("language", lang)}
                        />
                      </span>
                    ))}
                  </div>
                )}

                {/* Courses Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-purple-600 mb-3" />
                      <p className="text-gray-600">Loading courses...</p>
                    </div>
                  ) : filteredCourses.length > 0 ? (
                    filteredCourses.slice(0, visibleCount).map((course) => (
                      <div key={course.id} className="px-0 h-full">
                        <div className="h-full flex flex-col rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group border border-white/20 backdrop-blur-xl bg-gradient-to-br from-white/40 to-white/10 hover:from-purple-50/60 hover:to-pink-50/60">
                          {/* Bestseller Ribbon */}
                          {course.bestseller && (
                            <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-3 py-1.5 flex items-center justify-between">
                              <span className="text-xs font-semibold flex items-center">
                                <Star
                                  className="w-3 h-3 mr-1"
                                  fill="currentColor"
                                />
                                Bestseller
                              </span>
                              <span className="text-xs">Top Rated</span>
                            </div>
                          )}

                          {/* Thumbnail */}
                          <div className="relative h-40 overflow-hidden bg-gray-200">
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                            <div className="absolute top-2 right-2">
                              <button
                                onClick={() => toggleBookmark(course.id)}
                                className={`p-2 rounded-xl backdrop-blur-md transition-all ${
                                  bookmarked.includes(course.id)
                                    ? "bg-purple-600 text-white"
                                    : "bg-white/80 text-gray-700 hover:bg-white"
                                }`}
                              >
                                <BookmarkPlus
                                  className="w-5 h-5"
                                  fill={
                                    bookmarked.includes(course.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                            </div>
                            {course.price === 0 && (
                              <div className="absolute bottom-2 left-2 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                                FREE
                              </div>
                            )}
                          </div>

                          {/* Card Body */}
                          <div className="p-5 flex flex-col gap-3 flex-1">
                            {/* Category Badge */}
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold">
                                {course.category}
                              </span>
                              <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                                {course.level}
                              </span>
                            </div>

                            {/* Title */}
                            <h4 className="text-base font-bold text-gray-900 group-hover:text-purple-700 transition-colors line-clamp-2 min-h-[3rem]">
                              {course.title}
                            </h4>

                            {/* Instructor */}
                            <p className="text-sm text-gray-600">
                              {course.instructor}
                            </p>

                            {/* Rating & Students */}
                            {course.isPosted ? (
                              <HireHutBadge className="self-start" />
                            ) : (
                            <div className="flex items-center gap-3 text-sm">
                              <div className="flex items-center gap-1">
                                <span className="font-bold text-gray-900">
                                  {course.rating}
                                </span>
                                <div className="flex">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3.5 h-3.5 ${
                                        i < Math.floor(course.rating)
                                          ? "text-yellow-400 fill-yellow-400"
                                          : "text-gray-300"
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-gray-500 text-xs">
                                  ({course.reviews.toLocaleString()})
                                </span>
                              </div>
                            </div>
                            )}

                            {/* Course Info */}
                            <div className="flex items-center gap-3 text-xs text-gray-600">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {course.duration}
                              </span>
                              {course.lectures > 0 && (
                                <span className="flex items-center gap-1">
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  {course.lectures} lectures
                                </span>
                              )}
                            </div>

                            {/* Students Enrolled */}
                            <div className="flex items-center gap-1 text-xs text-gray-600">
                              <Users className="w-3.5 h-3.5" />
                              <span>
                                {course.students.toLocaleString()} students
                              </span>
                            </div>

                            {/* Tags */}
                            <div className="flex flex-wrap gap-2 mt-2">
                              {course.tags.slice(0, 3).map((tag, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>

                            {/* Price & CTA - Footer */}
                            <div className="pt-3 mt-auto border-t border-gray-200 flex items-center justify-between">
                              <div>
                                {course.price === 0 ? (
                                  <div className="text-xl font-bold text-green-600">
                                    FREE
                                  </div>
                                ) : (
                                  <div className="flex items-baseline gap-2">
                                    <span className="text-2xl font-bold text-gray-900">
                                      ₹{course.price}
                                    </span>
                                    {course.originalPrice && (
                                      <span className="text-sm text-gray-500 line-through">
                                        ₹{course.originalPrice}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {course.originalPrice && course.price > 0 && (
                                  <div className="text-xs text-green-600 font-semibold">
                                    {Math.round(
                                      ((course.originalPrice - course.price) /
                                        course.originalPrice) *
                                        100
                                    )}
                                    % off
                                  </div>
                                )}
                              </div>

                              <button
                                onClick={() => {
                                  trackPostClick(course);
                                  if (course.applyUrl && course.applyUrl !== "#") {
                                    window.open(course.applyUrl, "_blank");
                                  }
                                }}
                                className="px-5 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl text-sm font-semibold hover:scale-[1.03] active:scale-95 transition-all shadow-md"
                              >
                                Enroll Now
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
                        No courses found
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Try adjusting your filters or search query
                      </p>
                      <button
                        onClick={clearAllFilters}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                      >
                        Clear All Filters
                      </button>
                    </div>
                  )}
                </div>

                {/* Load More */}
                {visibleCount < filteredCourses.length && (
                  <div className="text-center mt-6">
                    <button
                      onClick={handleLoadMore}
                      className="px-6 py-2.5 bg-white text-purple-600 border-2 border-purple-600 rounded-lg font-semibold hover:bg-purple-50 transition-all duration-300 flex items-center mx-auto text-sm"
                    >
                      Load More Courses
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