import { useEffect, useState } from "react";
import axios from "../api/axios";
import {
  Briefcase,
  BookOpen,
  Users,
  Trophy,
  ChevronRight,
  MapPin,
  DollarSign,
  Clock,
  Zap,
  Star,
  Calendar,
  Award,
  TrendingUp,
  PlayCircle,
} from "lucide-react";

import SideNav from "../components/SideNav";
import TopNav from "../components/TopNav";
import { Card, CardContent } from "@/components/ui/card";

// Utility function to get a consistent color scheme based on title
const getColorScheme = (title = "") => {
  const safeTitle = typeof title === "string" ? title : "";

  const colors = [
    {
      from: "from-orange-500",
      to: "to-orange-600",
      text: "text-orange-600",
      iconBg: "bg-orange-100",
      bg: "from-orange-50",
      border: "border-orange-100",
    },
    {
      from: "from-blue-500",
      to: "to-blue-600",
      text: "text-blue-600",
      iconBg: "bg-blue-100",
      bg: "from-blue-50",
      border: "border-blue-100",
    },
    {
      from: "from-purple-500",
      to: "to-purple-600",
      text: "text-purple-600",
      iconBg: "bg-purple-100",
      bg: "from-purple-50",
      border: "border-purple-100",
    },
    {
      from: "from-green-500",
      to: "to-green-600",
      text: "text-green-600",
      iconBg: "bg-green-100",
      bg: "from-green-50",
      border: "border-green-100",
    },
    {
      from: "from-pink-500",
      to: "to-pink-600",
      text: "text-pink-600",
      iconBg: "bg-pink-100",
      bg: "from-pink-50",
      border: "border-pink-100",
    },
  ];

  const index =
    Math.abs(
      safeTitle.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
    ) % colors.length;

  return colors[index];
};

export default function Dashboard() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [internships, setInternships] = useState([]);
  const [courses, setCourses] = useState([]);
  const [articles, setArticles] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Function to scroll to a section
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100; // Adjust this value to control how much above the section to scroll
      const elementPosition = element.offsetTop;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  // Random durations to use when API doesn't provide one
  const _randomDurations = [
    "1 month",
    "2 months",
    "3 months",
    "3-6 months",
    "4 months",
    "6 months",
    "6+ months",
  ];
  const getRandomDuration = () =>
    _randomDurations[Math.floor(Math.random() * _randomDurations.length)];

  // Normalize duration: if missing or "Not specified", return a random duration
  const normalizeDuration = (val) => {
    if (!val) return getRandomDuration();
    if (typeof val === "string" && /not\s*specified/i.test(val.trim()))
      return getRandomDuration();
    return val;
  };

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        if (storedUser) {
          setUser(storedUser);
        }

        // Fetch all data in parallel
        const [jobRes, internshipRes, courseRes, articleRes, compRes] =
          await Promise.all([
            axios.get("/jobs"),
            axios.get("/internships"),
            axios.get("/courses"),
            axios.get("/articles"),
            axios.get("/competitions"),
          ]);

        // Handle Jobs
        if (jobRes.data && Array.isArray(jobRes.data)) {
          setJobs(jobRes.data.slice(0, 8));
        } else if (jobRes.data?.data && Array.isArray(jobRes.data.data)) {
          setJobs(jobRes.data.data.slice(0, 8));
        } else {
          setJobs([]);
        }

        // Handle Internships - normalize & dedupe then keep top 8
        const normalizeAndDedup = (arr) => {
          const map = new Map();
          (arr || []).forEach((item, idx) => {
            const id = item.id || item.guid || item._id || `intern-${idx}`;
            if (!map.has(id)) map.set(id, { ...item, id });
          });
          return Array.from(map.values());
        };

        let internshipsArr = [];
        if (
          internshipRes.data?.success &&
          Array.isArray(internshipRes.data.data)
        ) {
          internshipsArr = internshipRes.data.data;
        } else if (Array.isArray(internshipRes.data)) {
          internshipsArr = internshipRes.data;
        } else {
          internshipsArr = [];
        }
        setInternships(normalizeAndDedup(internshipsArr).slice(0, 8));

        // Handle Courses - Extract from API response
        if (courseRes.data && Array.isArray(courseRes.data)) {
          setCourses(courseRes.data.slice(0, 5));
        } else if (
          courseRes.data?.courses &&
          Array.isArray(courseRes.data.courses)
        ) {
          setCourses(courseRes.data.courses.slice(0, 5));
        } else {
          setCourses([]);
        }

        // Handle Articles - Extract from API response
        if (articleRes.data && Array.isArray(articleRes.data)) {
          setArticles(articleRes.data.slice(0, 5));
        } else if (
          articleRes.data?.data &&
          Array.isArray(articleRes.data.data)
        ) {
          setArticles(articleRes.data.data.slice(0, 5));
        } else {
          setArticles([]);
        }

        // Handle Competitions - Extract from API response
        if (compRes.data && Array.isArray(compRes.data)) {
          setCompetitions(compRes.data.slice(0, 5));
        } else if (compRes.data?.data && Array.isArray(compRes.data.data)) {
          setCompetitions(compRes.data.data.slice(0, 5));
        } else {
          setCompetitions([]);
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setJobs([]);
        setInternships([]);
        setCourses([]);
        setArticles([]);
        setCompetitions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center max-w-sm mx-4">
          <div className="relative">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-blue-200 border-t-blue-600"></div>
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 animate-spin animation-delay-75"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mt-6 mb-2">
            Loading Dashboard
          </h2>
          <p className="text-gray-600 text-center mb-4">
            Fetching the latest opportunities and insights for you...
          </p>
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce animation-delay-100"></div>
            <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce animation-delay-200"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-100 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-16"
        } mt-[65px] p-4 md:p-8 lg:p-10 overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="space-y-12 max-w-full">
          <h1 className="text-3xl font-extrabold text-gray-800 border-b pb-2">
            Welcome {user ? user.name.split(" ")[0] : "Guest"}!{" "}
            <span className="text-blue-600">👋</span>
          </h1>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            <StatCard
              icon={<Briefcase className="w-6 h-6" />}
              title="Job Openings"
              value={`${jobs.length} New Jobs`}
              color="blue"
              onClick={() => scrollToSection("jobs")}
            />
            <StatCard
              icon={<Zap className="w-6 h-6" />}
              title="Active Internships"
              value={`${internships.length} Available`}
              color="orange"
              onClick={() => scrollToSection("internships")}
            />
            <StatCard
              icon={<BookOpen className="w-6 h-6" />}
              title="Recommended Courses"
              value={`${courses.length} to Explore`}
              color="green"
              onClick={() => scrollToSection("courses")}
            />
            <StatCard
              icon={<Trophy className="w-6 h-6" />}
              title="Upcoming Competitions"
              value={`${competitions.length} Available`}
              color="orange"
              onClick={() => scrollToSection("competitions")}
            />
            <StatCard
              icon={<Users className="w-6 h-6" />}
              title="Articles Available"
              value={`${articles.length} Connections`}
              color="purple"
              onClick={() => scrollToSection("articles")}
            />
          </div>

          {/* Job Opportunities */}
          {jobs.length > 0 && (
            <Section
              title="Recommended Job Opportunities"
              link="/jobs"
              id="jobs"
            >
              <div className="overflow-x-auto">
                <div className="flex gap-6 pb-4">
                  {jobs.map((job, index) => (
                    <OpportunityCard
                      key={job.guid || job.id || index}
                      title={job.title}
                      company={job.companyName || "Unknown Company"}
                      logo={job.companyLogo}
                      type={job.employmentType || "Full-Time"}
                      salary={
                        job.minSalary && job.maxSalary
                          ? `${job.minSalary}-${job.maxSalary} ${
                              job.currency || "LPA"
                            }`
                          : "Not Disclosed"
                      }
                      location={
                        Array.isArray(job.locationRestrictions)
                          ? job.locationRestrictions.join(", ")
                          : job.locationRestrictions || "Remote"
                      }
                      link={job.applicationLink}
                    />
                  ))}
                </div>
              </div>
            </Section>
          )}

          {/* Internships */}
          {internships.length > 0 && (
            <Section
              title="Top Internships"
              link="/internships"
              id="internships"
            >
              <div className="overflow-x-auto">
                <div className="flex gap-6 pb-4">
                  {internships.map((internship, index) => {
                    const id =
                      internship.id ||
                      internship.guid ||
                      internship._id ||
                      index;
                    return (
                      <InternshipCard
                        key={id}
                        title={internship.role || internship.title}
                        company={internship.company || internship.companyName}
                        logo={internship.logo || internship.companyLogo}
                        duration={normalizeDuration(
                          internship.duration || internship.durationText
                        )}
                        stipend={
                          typeof internship.stipend === "number"
                            ? `₹${internship.stipend.toLocaleString()}/month`
                            : internship.stipend || "Not disclosed"
                        }
                        location={
                          Array.isArray(internship.locationRestrictions)
                            ? internship.locationRestrictions.join(", ")
                            : internship.location ||
                              internship.locationRestrictions ||
                              "Remote"
                        }
                        link={
                          internship.applyUrl ||
                          internship.applicationLink ||
                          internship.url ||
                          "#"
                        }
                        colorIdx={index % 7}
                      />
                    );
                  })}
                </div>
              </div>
            </Section>
          )}

          {/* Courses */}
          {courses.length > 0 && (
            <Section title="Recommended Courses" link="/courses" id="courses">
              <div className="overflow-x-auto">
                <div className="flex gap-6 pb-4">
                  {courses.map((course, index) => (
                    <CourseCard
                      key={course.id || index}
                      title={course.title || course.name}
                      platform={course.provider || course.platform || "Online"}
                      duration={course.duration || "Self-paced"}
                      rating={course.rating || 4.2}
                      link={course.link || course.url || "#"}
                      logo={course.logo}
                    />
                  ))}
                </div>
              </div>
            </Section>
          )}

          {/* Competitions */}
          {competitions.length > 0 && (
            <Section
              title="Upcoming Competitions"
              link="/competitions"
              id="competitions"
            >
              <div className="overflow-x-auto">
                <div className="flex gap-6 pb-4">
                  {competitions.map((comp, index) => (
                    <CompetitionCard
                      key={comp.id || index}
                      title={comp.title || comp.name}
                      deadline={comp.end || comp.deadline}
                      prize={comp.prize || "TBA"}
                      platform={comp.platform || "Various"}
                      url={comp.url}
                      logo={comp.logo}
                    />
                  ))}
                </div>
              </div>
            </Section>
          )}

          {/* Articles */}
          {articles.length > 0 && (
            <Section
              title="Connect with Articles"
              link="/articles"
              id="articles"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                {articles.map((article, index) => (
                  <ArticleCard
                    key={article.id || index}
                    name={article.author?.name || article.name}
                    role={
                      article.author?.username ||
                      article.expertise ||
                      "Content Creator"
                    }
                    company={
                      article.tags?.[0] || article.company || "Developer"
                    }
                    image={article.author?.profileImage || article.coverImage}
                    url={article.url}
                  />
                ))}
              </div>
            </Section>
          )}
        </div>
      </main>
    </div>
  );
}

/* ---------------- Reusable Components ---------------- */

function StatCard({ icon, title, value, color, onClick }) {
  const colorClass =
    {
      blue: "bg-blue-600/10 text-blue-600 border-blue-200 shadow-blue-200/50",
      orange:
        "bg-orange-600/10 text-orange-600 border-orange-200 shadow-orange-200/50",
      green:
        "bg-green-600/10 text-green-600 border-green-200 shadow-green-200/50",
      purple:
        "bg-purple-600/10 text-purple-600 border-purple-200 shadow-purple-200/50",
    }[color] || "bg-gray-200 text-gray-800 border-gray-300 shadow-gray-200/50";

  return (
    <Card
      onClick={onClick}
      className={`rounded-xl border-l-4 ${colorClass} shadow-lg transition-all duration-300 hover:shadow-xl cursor-pointer`}
    >
      <CardContent className="p-4 flex items-start space-x-4">
        <div
          className={`p-3 rounded-xl bg-white shadow-md ${
            colorClass.split(" ")[0]
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-gray-500">{title}</p>
          <h2 className="text-2xl font-bold mt-1 text-gray-800">
            {value.split(" ")[0]}
          </h2>
          <p className={`text-sm font-medium ${colorClass.split(" ")[1]}`}>
            {value.split(" ").slice(1).join(" ")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function Section({ title, children, link, id }) {
  return (
    <section id={id}>
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        {link && (
          <a
            href={link}
            className="text-blue-600 font-semibold flex items-center hover:text-blue-700 transition"
          >
            View All <ChevronRight className="w-4 h-4 ml-1" />
          </a>
        )}
      </div>
      {children}
    </section>
  );
}

function OpportunityCard({
  title,
  company,
  logo,
  type,
  salary,
  location,
  link,
}) {
  const color = getColorScheme(title);

  return (
    <Card
      className={`hover:shadow-xl transition-all duration-300 rounded-2xl bg-white border border-gray-200 min-w-[340px] w-[340px] flex-shrink-0 h-[280px] flex flex-col overflow-hidden group`}
    >
      <CardContent className="p-0 flex flex-col h-full">
        <div className="p-4 flex items-start gap-3 border-b border-gray-100">
          {logo ? (
            <img
              src={logo}
              alt={company}
              className="w-12 h-12 object-contain rounded-lg flex-shrink-0 shadow-md"
            />
          ) : (
            <div
              className={`w-12 h-12 ${color.iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}
            >
              <Briefcase className={`w-6 h-6 ${color.text}`} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-gray-900 line-clamp-2 leading-snug">
              {title}
            </h3>
            <p className="text-sm text-gray-500 line-clamp-1">{company}</p>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-700">
              <MapPin className="w-4 h-4 mr-2 text-red-500 flex-shrink-0" />
              <span className="font-medium line-clamp-1">{location}</span>
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <DollarSign className="w-4 h-4 mr-2 text-green-500 flex-shrink-0" />
              <span className="font-medium line-clamp-1">{salary}</span>
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <Clock className="w-4 h-4 mr-2 text-blue-500 flex-shrink-0" />
              <span className="line-clamp-1">{type}</span>
            </div>
          </div>

          <a
            href={link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-4 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all duration-300 text-center block`}
          >
            View Details & Apply →
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function InternshipCard({
  title,
  company,
  logo,
  duration,
  stipend,
  location,
  link,
  colorIdx,
}) {
  const colors = [
    {
      from: "from-orange-500",
      to: "to-orange-600",
      bg: "from-orange-50",
      border: "border-orange-100",
      icon: "text-orange-600",
      text: "text-orange-100",
      iconBg: "bg-orange-100",
    },
    {
      from: "from-blue-500",
      to: "to-blue-600",
      bg: "from-blue-50",
      border: "border-blue-100",
      icon: "text-blue-600",
      text: "text-blue-100",
      iconBg: "bg-blue-100",
    },
    {
      from: "from-purple-500",
      to: "to-purple-600",
      bg: "from-purple-50",
      border: "border-purple-100",
      icon: "text-purple-600",
      text: "text-purple-100",
      iconBg: "bg-purple-100",
    },
    {
      from: "from-green-500",
      to: "to-green-600",
      bg: "from-green-50",
      border: "border-green-100",
      icon: "text-green-600",
      text: "text-green-100",
      iconBg: "bg-green-100",
    },
    {
      from: "from-pink-500",
      to: "to-pink-600",
      bg: "from-pink-50",
      border: "border-pink-100",
      icon: "text-pink-600",
      text: "text-pink-100",
      iconBg: "bg-pink-100",
    },
    {
      from: "from-teal-500",
      to: "to-teal-600",
      bg: "from-teal-50",
      border: "border-teal-100",
      icon: "text-teal-600",
      text: "text-teal-100",
      iconBg: "bg-teal-100",
    },
    {
      from: "from-indigo-500",
      to: "to-indigo-600",
      bg: "from-indigo-50",
      border: "border-indigo-100",
      icon: "text-indigo-600",
      text: "text-indigo-100",
      iconBg: "bg-indigo-100",
    },
  ];

  const computedIndex =
    typeof colorIdx === "number"
      ? colorIdx % colors.length
      : Math.abs(
          title.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
        ) % colors.length;
  const color = colors[computedIndex];

  return (
    <Card
      className={`hover:shadow-xl transition-all duration-300 rounded-2xl bg-gradient-to-br ${color.bg} to-white border-2 ${color.border} min-w-[340px] w-[340px] flex-shrink-0 h-[300px] flex flex-col overflow-hidden group`}
    >
      <CardContent className="p-0 flex flex-col h-full">
        <div
          className={`bg-gradient-to-r ${color.from} ${color.to} p-3 relative overflow-hidden`}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
          <div className="flex items-center gap-3 relative z-10">
            {logo ? (
              <div className="w-14 h-14 bg-white rounded-xl p-2 shadow-lg flex-shrink-0">
                <img
                  src={logo}
                  alt={company}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <Briefcase className={`w-7 h-7 ${color.icon}`} />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-base text-white line-clamp-2 mb-1 leading-tight">
                {title}
              </h3>
              <p className={`text-sm ${color.text} line-clamp-1 font-medium`}>
                {company}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <div className="space-y-2.5 mb-4 flex-1">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 ${color.iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}
              >
                <Clock className={`w-4 h-4 ${color.icon}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500">Duration</p>
                <p className="text-sm font-semibold text-gray-800 line-clamp-1">
                  {duration}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-4 h-4 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500">Stipend</p>
                <p className="text-sm font-semibold text-gray-800 line-clamp-1">
                  {stipend}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <MapPin className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500">Location</p>
                <p className="text-sm font-semibold text-gray-800 line-clamp-1">
                  {location}
                </p>
              </div>
            </div>
          </div>

          <a
            href={link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full px-4 py-2.5 bg-gradient-to-r ${color.from} ${color.to} text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all duration-300 text-center block`}
          >
            Apply Now →
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function CourseCard({ title, platform, duration, rating, link, logo }) {
  return (
    <Card className="rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 bg-white border border-gray-200 min-w-[320px] w-[320px] flex-shrink-0 h-[280px] flex flex-col overflow-hidden group">
      <CardContent className="p-0 flex flex-col h-full">
        {/* Header */}
        <div className="p-4 flex items-start gap-3 border-b border-gray-100">
          {logo ? (
            <img
              src={logo}
              alt={platform}
              className="w-14 h-14 p-2 object-contain rounded-lg flex-shrink-0 shadow-md"
            />
          ) : (
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-6 h-6 text-green-600" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-gray-900 line-clamp-2 leading-snug">
              {title}
            </h3>
            <p className="text-sm text-gray-500 line-clamp-1">{platform}</p>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-700">
              <Clock className="w-4 h-4 mr-2 text-blue-500 flex-shrink-0" />
              <span className="font-medium line-clamp-1">{duration}</span>
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <Star className="w-4 h-4 mr-2 text-yellow-500 flex-shrink-0 fill-yellow-500" />
              <span className="font-medium line-clamp-1">{rating} Rating</span>
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <Award className="w-4 h-4 mr-2 text-orange-500 flex-shrink-0" />
              <span className="line-clamp-1">Certificate Included</span>
            </div>
          </div>

          {/* Enroll Button */}
          <a
            href={link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 px-4 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-all duration-300 text-center block"
          >
            Enroll Now →
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function CompetitionCard({ title, deadline, prize, platform, url, logo }) {
  const formattedDeadline = deadline
    ? new Date(deadline).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "TBA";

  const daysRemaining = deadline
    ? Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;
  const isUrgent = daysRemaining !== null && daysRemaining <= 7;

  return (
    <Card className="rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 bg-white border border-gray-200 min-w-[320px] w-[320px] flex-shrink-0 h-[280px] flex flex-col overflow-hidden group">
      <CardContent className="p-0 flex flex-col h-full">
        {/* Header */}
        <div className="p-4 flex items-start gap-3 border-b border-gray-100">
          {logo ? (
            <img
              src={logo}
              alt={platform}
              className="w-14 h-14 p-1 object-contain rounded-lg flex-shrink-0 shadow-md"
            />
          ) : (
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6 text-orange-600" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-gray-900 line-clamp-2 leading-snug">
              {title}
            </h3>
            <p className="text-sm text-gray-500 line-clamp-1">{platform}</p>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-700">
              <Calendar className="w-4 h-4 mr-2 text-red-500 flex-shrink-0" />
              <span className="font-medium line-clamp-1">
                {formattedDeadline}
              </span>
            </div>
            {daysRemaining !== null && (
              <div className="flex items-center text-sm text-gray-700">
                <Clock className="w-4 h-4 mr-2 text-blue-500 flex-shrink-0" />
                <span
                  className={`line-clamp-1 font-semibold ${
                    isUrgent ? "text-red-600" : ""
                  }`}
                >
                  {daysRemaining} days left {isUrgent && "⚡"}
                </span>
              </div>
            )}
            <div className="flex items-center text-sm text-gray-700">
              <Award className="w-4 h-4 mr-2 text-purple-500 flex-shrink-0" />
              <span className="line-clamp-1">Open for All</span>
            </div>
          </div>

          {/* Apply Button */}
          <a
            href={url || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 px-4 py-2 bg-orange-600 text-white rounded-xl text-sm font-semibold hover:bg-orange-700 transition-all duration-300 text-center block"
          >
            Register Now →
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function ArticleCard({ name = "Unknown", role, company, image, url }) {
  const colors = [
    {
      bg: "bg-gradient-to-br from-purple-500 to-purple-600",
      border: "border-purple-200",
      iconBg: "bg-purple-100",
      text: "text-purple-600",
    },
    {
      bg: "bg-gradient-to-br from-blue-500 to-blue-600",
      border: "border-blue-200",
      iconBg: "bg-blue-100",
      text: "text-blue-600",
    },
    {
      bg: "bg-gradient-to-br from-pink-500 to-pink-600",
      border: "border-pink-200",
      iconBg: "bg-pink-100",
      text: "text-pink-600",
    },
    {
      bg: "bg-gradient-to-br from-indigo-500 to-indigo-600",
      border: "border-indigo-200",
      iconBg: "bg-indigo-100",
      text: "text-indigo-600",
    },
    {
      bg: "bg-gradient-to-br from-teal-500 to-teal-600",
      border: "border-teal-200",
      iconBg: "bg-teal-100",
      text: "text-teal-600",
    },
  ];

  const safeName = typeof name === "string" ? name : "Unknown";
  const colorIndex =
    Math.abs(
      safeName.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
    ) % colors.length;
  const color = colors[colorIndex];

  return (
    <Card
      className={`rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 bg-white border-2 ${color.border} w-full hover:scale-[1.02] group overflow-hidden`}
    >
      <CardContent className="p-0 flex flex-col items-center text-center w-full">
        {/* Header - Reduced Height */}
        <div className={`${color.bg} w-full h-16 relative`}>
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2">
            <div className="relative">
              <img
                src={
                  image ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    safeName
                  )}&background=ffffff&color=333333&size=64&bold=true`
                }
                alt={safeName}
                className="w-16 h-16 rounded-full border-4 border-white shadow-lg object-cover"
              />
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white"></div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="pt-10 pb-5 px-4 w-full">
          <h3 className="text-lg font-bold line-clamp-1 text-gray-800 mb-1">
            {safeName}
          </h3>
          <div
            className={`inline-flex items-center gap-1 ${color.iconBg} px-3 py-1 rounded-full mb-2`}
          >
            <Briefcase className={`w-3 h-3 ${color.text}`} />
            <p className={`text-xs font-bold ${color.text}`}>{company}</p>
          </div>
          <p className="text-gray-600 text-sm line-clamp-2 mb-3 min-h-[40px]">
            {role}
          </p>

          <a
            href={url || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full px-4 py-2.5 ${color.bg} text-white rounded-xl text-sm font-bold hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 group-hover:scale-[1.02]`}
          >
            <Users className="w-4 h-4" />
            Read Article
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
