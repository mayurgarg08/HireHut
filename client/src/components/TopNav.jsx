import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, User, Home, FileText, Users, Mail, Briefcase, BookOpen, Trophy, Newspaper, Bell } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { LayoutDashboard } from "lucide-react";
import { getStoredUser, isStaff } from "@/lib/auth";

export default function Navbar({ setIsOpen, isOpen }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  const suggestions = [
    { name: "Dashboard", path: "/", icon: Home, description: "Your main dashboard" },
    { name: "Internships", path: "/internships", icon: Briefcase, description: "Browse internship opportunities" },
    { name: "Jobs", path: "/jobs", icon: Briefcase, description: "Explore job openings" },
    { name: "Courses", path: "/courses", icon: BookOpen, description: "Learn new skills" },
    { name: "Competitions", path: "/competitions", icon: Trophy, description: "Participate in competitions" },
    { name: "Articles", path: "/articles", icon: Newspaper, description: "Read latest articles" },
    { name: "Connections", path: "/connections", icon: Users, description: "Manage your network" },
    { name: "Messages", path: "/messages", icon: Mail, description: "Chat with connections" },
    { name: "Profile", path: "/profile", icon: User, description: "View your profile" },
    { name: "Resume", path: "/resume", icon: FileText, description: "Build your resume" },
    { name: "Notifications", path: "/notifications", icon: Bell, description: "View notifications" },
  ];
  const staff = isStaff(getStoredUser());
  if (staff) {
    suggestions.unshift({ name: "Studio", path: "/studio", icon: LayoutDashboard, description: "Post and manage opportunities" });
  }

  const filteredSuggestions = suggestions.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSuggestionClick = (path) => {
    navigate(path);
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredSuggestions.length > 0) {
      handleSuggestionClick(filteredSuggestions[0].path);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href =
      `https://accounts.google.com/Logout?continue=https://appengine.google.com/_ah/logout?continue=${window.location.origin}/login`;
    navigate("/login");
  };

  return (
    <nav className="w-full bg-white shadow-sm border-b fixed top-0 left-0 z-30">
      <div className="px-6 flex items-center justify-between h-16">
        {/* Left Section */}
        <div className="flex items-center gap-x-6">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-gray-500 hover:text-gray-600 text-2xl"
            style={{ lineHeight: 1 }}
          >
            ☰
          </button>

          <Link to="/" className="flex items-center">
            <img
              src="/logo.png"
              alt="HireHut"
              className="h-11 ml-7 object-contain"
            />
          </Link>

          {/* Search with Suggestions */}
          <div className="relative hidden md:block ml-2" ref={searchRef}>
            <form onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="Search Opportunities..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                className="pl-10 pr-4 py-2 w-64 rounded-full border border-gray-300
                focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-500" />
            </form>

            {/* Suggestions Dropdown */}
            {showSuggestions && searchQuery && (
              <div className="absolute top-full mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 max-h-96 overflow-y-auto z-50">
                {filteredSuggestions.length > 0 ? (
                  <div className="py-2">
                    {filteredSuggestions.map((suggestion) => {
                      const Icon = suggestion.icon;
                      return (
                        <button
                          key={suggestion.path}
                          onClick={() => handleSuggestionClick(suggestion.path)}
                          className="w-full px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors text-left"
                        >
                          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm">
                              {suggestion.name}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {suggestion.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-4 py-8 text-center">
                    <p className="text-gray-500 text-sm">No results found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Try searching for jobs, internships, courses, etc.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center Menu */}
        <div className="hidden md:flex items-center text-gray-700 font-medium ml-44 gap-x-10">
          <Link
            to="/internships"
            className={`nav-link ${
              location.pathname === "/internships" ? "active" : ""
            }`}
          >
            Internships
          </Link>
          <Link
            to="/jobs"
            className={`nav-link ${
              location.pathname === "/jobs" ? "active" : ""
            }`}
          >
            Jobs
          </Link>
          <Link
            to="/courses"
            className={`nav-link ${
              location.pathname === "/courses" ? "active" : ""
            }`}
          >
            Courses
          </Link>
          <Link
            to="/competitions"
            className={`nav-link ${
              location.pathname === "/competitions" ? "active" : ""
            }`}
          >
            Competitions
          </Link>
          <Link
            to="/articles"
            className={`nav-link ${
              location.pathname === "/articles" ? "active" : ""
            }`}
          >
            Articles
          </Link>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-x-4">
          <div className="hidden md:block h-8 border-l border-gray-200"></div>

          {token ? (
            <>
              {/* {staff && (
                <Link
                  to="/studio"
                  className="hidden lg:flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-full
                  bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md hover:shadow-lg hover:scale-[1.03] transition"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Studio
                </Link>
              )} */}
              <Link
                to="/profile"
                className="flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-full 
                border border-gray-300 hover:bg-gray-100 transition"
              >
                <User className="w-4 h-4 text-gray-600" />
                My Profile
              </Link>

              <button
                onClick={handleLogout}
                className="px-5 py-2 mr-7 text-sm font-medium rounded-full bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-5 py-2 text-sm font-medium rounded-full border border-gray-300 hover:bg-gray-100"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2 text-sm font-medium rounded-full bg-blue-600 text-white hover:bg-blue-700"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}