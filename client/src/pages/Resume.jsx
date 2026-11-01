import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Download,
  Edit2,
  Plus,
  Trash2,
  Save,
  X,
  Briefcase,
  GraduationCap,
  Award,
  Code,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Globe,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { fetchMyResumes, createOrUpdateResume } from "../api/resume";
import axiosInstance from "../api/axios";
import { useLocation, useNavigate } from "react-router-dom";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";

const LIST_SECTIONS = ["education", "experience", "projects", "certifications", "achievements"];

// The database doesn't store the editor's item ids, so give every loaded item one.
// Without this, editing or deleting one entry would change every entry in that section.
const withIds = (resume) => {
  const copy = { ...resume, skills: { technical: [], soft: [], ...(resume.skills || {}) } };
  LIST_SECTIONS.forEach((section) => {
    copy[section] = (resume[section] || []).map((item, i) => ({
      ...item,
      id: item.id || `${section}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
    }));
  });
  return copy;
};

// "2024-05" -> "May 2024" for display; free-text dates are shown as typed
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = (v) => {
  const m = String(v || "").match(/^(\d{4})-(\d{2})$/);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : v || "";
};
const dateRange = (start, end, current) =>
  [fmtDate(start), current ? "Present" : fmtDate(end)].filter(Boolean).join(" – ");

// Each non-empty line of a description is one bullet point
const toBullets = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

function Bullets({ text, className = "" }) {
  const items = toBullets(text);
  if (!items.length) return null;
  return (
    <ul className={`list-disc pl-5 space-y-1 text-gray-600 ${className}`}>
      {items.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  );
}

const BULLET_HINT = "One point per line. Each line becomes a bullet. Start with an action verb and add numbers (e.g. \"Reduced load time by 40%\").";

export default function HireHutResume() {
  const [isEditing, setIsEditing] = useState(false);
  const [hasExistingResume, setHasExistingResume] = useState(false);
  const [showAlert, setShowAlert] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [resumeData, setResumeData] = useState({
    personalInfo: {
      fullName: "",
      email: "",
      phone: "",
      location: "",
      linkedin: "",
      github: "",
      portfolio: "",
      objective: "",
    },
    education: [],
    experience: [],
    projects: [],
    skills: {
      technical: [],
      soft: [],
    },
    certifications: [],
    achievements: [],
  });

  const resumeRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const autoDownloadRequested = !!location?.state?.autoDownload;
  const autoDownloadTriggeredRef = useRef(false);

  useEffect(() => {
    const loadResume = async () => {
      const res = await fetchMyResumes();
      if (res.success && res.resumes?.length > 0) {
        setResumeData(withIds(res.resumes[0]));
        setHasExistingResume(true);
      }
    };
    loadResume();
  }, []);

  // auto-trigger download when navigated from Profile (state.autoDownload = true)
  useEffect(() => {
    if (!autoDownloadRequested) return;
    if (autoDownloadTriggeredRef.current) return;
    // wait until resumeData is loaded and hasExistingResume set
    if (hasExistingResume && resumeData) {
      autoDownloadTriggeredRef.current = true;
      // call download; after triggering clear navigation state to avoid repeat
      (async () => {
        try {
          await handleDownload();
        } finally {
          // remove state so refresh won't re-trigger
          try {
            navigate("/resume", { replace: true });
          } catch {}
        }
      })();
    }
  }, [autoDownloadRequested, hasExistingResume, resumeData, navigate]);

  const handlePersonalInfoChange = (field, value) => {
    setResumeData((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  };

  const addSection = (section) => {
    const newItem =
      section === "education"
        ? {
            id: Date.now(),
            institution: "",
            degree: "",
            field: "",
            startDate: "",
            endDate: "",
            gpa: "",
            description: "",
          }
        : section === "experience"
        ? {
            id: Date.now(),
            company: "",
            position: "",
            location: "",
            startDate: "",
            endDate: "",
            current: false,
            description: "",
          }
        : section === "projects"
        ? {
            id: Date.now(),
            name: "",
            technologies: "",
            startDate: "",
            endDate: "",
            description: "",
            link: "",
            github: "",
          }
        : section === "certifications"
        ? {
            id: Date.now(),
            name: "",
            issuer: "",
            date: "",
            location: "",
          }
        : {
            id: Date.now(),
            description: "",
          };

    setResumeData((prev) => ({
      ...prev,
      [section]: [...prev[section], newItem],
    }));
  };

  const updateSection = (section, id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      [section]: prev[section].map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeSection = (section, id) => {
    setResumeData((prev) => ({
      ...prev,
      [section]: prev[section].filter((item) => item.id !== id),
    }));
  };

  const addSkill = (type, skill) => {
    if (skill.trim()) {
      setResumeData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          [type]: [...prev.skills[type], skill.trim()],
        },
      }));
    }
  };

  const removeSkill = (type, index) => {
    setResumeData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [type]: prev.skills[type].filter((_, i) => i !== index),
      },
    }));
  };

  const handleSave = async () => {
    // debug token presence
    console.log("Saving resume, token:", localStorage.getItem("token"));
    const res = await createOrUpdateResume(resumeData);
    console.log("Save response:", res);
    if (res.success) {
      const updatedProfile = await axiosInstance.get("/profile/me");
      localStorage.setItem(
        "profileData",
        JSON.stringify(updatedProfile.data.data)
      );
      window.dispatchEvent(new Event("profileUpdated"));
      alert("Resume saved successfully!");
      setHasExistingResume(true);
      setIsEditing(false);
    } else {
      // show more useful message if available
      const message =
        res?.error?.message ||
        res?.error ||
        `Status: ${res.status || "unknown"}`;
      alert(`Failed to save resume. ${message}`);
    }
  };

  const saveResume = async (payload) => {
    // after successful save
    window.dispatchEvent(new Event("resumeUpdated"));
  };

  // The server renders a real-text PDF (selectable, ATS-readable, clickable links)
  // from whatever is currently in the editor, saved or not.
  const handleDownload = async () => {
    try {
      const payload = { ...resumeData };
      const res = await axiosInstance.post("/resume/pdf", payload, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download =
        (resumeData.personalInfo.fullName || "resume").trim().replace(/\s+/g, "_").toLowerCase() + "_resume.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error("PDF download error:", err);
      alert("❌ Couldn't generate the PDF. Please try again.");
    }
  };

  const SkillInput = ({ type, label }) => {
    const [input, setInput] = useState("");
    return (
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter") {
                addSkill(type, input);
                setInput("");
              }
            }}
            placeholder="Type and press Enter"
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
          />
          <button
            onClick={() => {
              addSkill(type, input);
              setInput("");
            }}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus size={20} />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {resumeData.skills[type].map((skill, idx) => (
            <span
              key={idx}
              className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md text-sm flex items-center gap-2 border border-blue-200"
            >
              {skill}
              <button
                onClick={() => removeSkill(type, idx)}
                className="hover:text-blue-900"
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="bg-white rounded-lg border border-gray-200 py-3 shadow-sm mb-4">
            <div className="max-w-7xl mx-auto px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-xl">H</span>
                  </div>
                  <h1 className="text-2xl font-semibold text-gray-900">
                    HireHut Resume
                  </h1>
                </div>
                <div className="flex items-center gap-3">
                  {!isEditing && hasExistingResume && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 px-6 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition border border-gray-300"
                    >
                      <Edit2 size={20} /> Edit
                    </button>
                  )}
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    <Download size={20} /> Download
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Alert Banner */}
          {showAlert && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-start gap-3">
              <AlertCircle
                className="text-amber-600 flex-shrink-0 mt-0.5"
                size={20}
              />
              <div className="flex-1">
                <p className="text-amber-800 text-sm">
                  This is the resume employers will see when you apply. Please
                  make sure it is up to date.
                </p>
              </div>
              <button
                onClick={() => setShowAlert(false)}
                className="text-amber-600 hover:text-amber-800"
              >
                <X size={18} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Resume Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personal Info Card */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex-1">
                    {isEditing ? (
                      <input
                        type="text"
                        placeholder="Your Full Name"
                        value={resumeData.personalInfo.fullName}
                        onChange={(e) =>
                          handlePersonalInfoChange("fullName", e.target.value)
                        }
                        className="text-3xl font-bold text-gray-900 w-full border-b-2 border-gray-300 focus:border-blue-500 outline-none pb-2"
                      />
                    ) : (
                      <h2 className="text-3xl font-bold text-gray-900">
                        {resumeData.personalInfo.fullName || "Your Name"}
                      </h2>
                    )}
                  </div>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 size={20} />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Mail size={16} className="text-gray-400" />
                      <input
                        type="email"
                        placeholder="email@example.com"
                        value={resumeData.personalInfo.email}
                        onChange={(e) =>
                          handlePersonalInfoChange("email", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone size={16} className="text-gray-400" />
                      <input
                        type="tel"
                        placeholder="+91 9876543210"
                        value={resumeData.personalInfo.phone}
                        onChange={(e) =>
                          handlePersonalInfoChange("phone", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin size={16} className="text-gray-400" />
                      <input
                        type="text"
                        placeholder="City, State"
                        value={resumeData.personalInfo.location}
                        onChange={(e) =>
                          handlePersonalInfoChange("location", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-sm text-gray-600">
                    {resumeData.personalInfo.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={16} /> {resumeData.personalInfo.email}
                      </div>
                    )}
                    {resumeData.personalInfo.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={16} /> {resumeData.personalInfo.phone}
                      </div>
                    )}
                    {resumeData.personalInfo.location && (
                      <div className="flex items-center gap-2">
                        <MapPin size={16} /> {resumeData.personalInfo.location}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Professional Summary */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide">
                    Professional Summary
                  </h3>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 size={18} />
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <textarea
                    placeholder={'2–3 lines: who you are, your strongest skills, and the role you want. E.g. "Final-year CSE student and MERN developer who has shipped 3 production apps, seeking an SDE internship."'}
                    value={resumeData.personalInfo.objective}
                    onChange={(e) =>
                      handlePersonalInfoChange("objective", e.target.value)
                    }
                    rows="4"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  />
                ) : (
                  <p className="text-gray-700 leading-relaxed">
                    {resumeData.personalInfo.objective ||
                      "Add a 2–3 line professional summary..."}
                  </p>
                )}
              </div>

              {/* Education */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                    <GraduationCap size={22} className="text-blue-600" />{" "}
                    Education
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => addSection("education")}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                    >
                      <Plus size={18} /> Add
                    </button>
                  )}
                </div>
                <div className="space-y-6">
                  {resumeData.education.map((edu) => (
                    <div key={edu.id} className="relative">
                      {isEditing && (
                        <button
                          onClick={() => removeSection("education", edu.id)}
                          className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 z-10"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {isEditing ? (
                        <div className="border border-gray-200 rounded-lg p-6 space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <input
                              type="text"
                              placeholder="Degree (e.g., B.Tech)"
                              value={edu.degree}
                              onChange={(e) =>
                                updateSection(
                                  "education",
                                  edu.id,
                                  "degree",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Field (e.g., Computer Science)"
                              value={edu.field}
                              onChange={(e) =>
                                updateSection(
                                  "education",
                                  edu.id,
                                  "field",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Institution Name"
                              value={edu.institution}
                              onChange={(e) =>
                                updateSection(
                                  "education",
                                  edu.id,
                                  "institution",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 md:col-span-2"
                            />
                            <input
                              type="text"
                              placeholder="CGPA/Percentage"
                              value={edu.gpa}
                              onChange={(e) =>
                                updateSection(
                                  "education",
                                  edu.id,
                                  "gpa",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Year (e.g., 2023 - 2027)"
                              value={edu.startDate}
                              onChange={(e) =>
                                updateSection(
                                  "education",
                                  edu.id,
                                  "startDate",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="border-l-4 border-blue-500 pl-6">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {edu.degree}
                                {edu.field && `, ${edu.field}`}
                              </h4>
                              <p className="text-gray-700">{edu.institution}</p>
                              {edu.gpa && (
                                <p className="text-sm text-gray-600 mt-1">
                                  {edu.gpa}
                                </p>
                              )}
                            </div>
                            {edu.startDate && (
                              <span className="text-sm text-gray-600 whitespace-nowrap ml-4">
                                {edu.startDate}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {resumeData.education.length === 0 && !isEditing && (
                    <p className="text-gray-500 text-center py-8">
                      No education added yet
                    </p>
                  )}
                </div>
              </div>

              {/* Experience */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                    <Briefcase size={22} className="text-blue-600" /> Experience
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => addSection("experience")}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                    >
                      <Plus size={18} /> Add
                    </button>
                  )}
                </div>
                <div className="space-y-6">
                  {resumeData.experience.map((exp) => (
                    <div key={exp.id} className="relative">
                      {isEditing && (
                        <button
                          onClick={() => removeSection("experience", exp.id)}
                          className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 z-10"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {isEditing ? (
                        <div className="border border-gray-200 rounded-lg p-6 space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <input
                              type="text"
                              placeholder="Position/Role"
                              value={exp.position}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "position",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Company Name"
                              value={exp.company}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "company",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Location (e.g. Pune · Hybrid)"
                              value={exp.location || ""}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "location",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 md:col-span-2"
                            />
                            <input
                              type="text"
                              placeholder="Start Date (e.g. May 2025)"
                              value={exp.startDate}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "startDate",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="End Date (e.g. Jul 2025)"
                              value={exp.endDate}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "endDate",
                                  e.target.value
                                )
                              }
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              disabled={exp.current}
                            />
                          </div>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={exp.current}
                              onChange={(e) =>
                                updateSection(
                                  "experience",
                                  exp.id,
                                  "current",
                                  e.target.checked
                                )
                              }
                              className="w-4 h-4 text-blue-600"
                            />
                            <span className="text-sm text-gray-700">
                              Currently working here
                            </span>
                          </label>
                          <p className="text-xs text-gray-500 -mb-2">{BULLET_HINT}</p>
                          <textarea
                            placeholder={"Built 6 REST APIs in Node.js for the HR portal\nCut page load time by 35% with caching"}
                            value={exp.description}
                            onChange={(e) =>
                              updateSection(
                                "experience",
                                exp.id,
                                "description",
                                e.target.value
                              )
                            }
                            rows="4"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      ) : (
                        <div className="border-l-4 border-green-500 pl-6">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {exp.position}
                              </h4>
                              <p className="text-gray-700">
                                {exp.company}
                                {exp.location && <span className="text-gray-500"> · {exp.location}</span>}
                              </p>
                            </div>
                            <span className="text-sm text-gray-600 whitespace-nowrap ml-4">
                              {dateRange(exp.startDate, exp.endDate, exp.current)}
                            </span>
                          </div>
                          <Bullets text={exp.description} className="mt-2" />
                        </div>
                      )}
                    </div>
                  ))}
                  {resumeData.experience.length === 0 && !isEditing && (
                    <p className="text-gray-500 text-center py-8">
                      No experience added yet
                    </p>
                  )}
                </div>
              </div>

              {/* Projects */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                    <Code size={22} className="text-blue-600" /> Projects
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => addSection("projects")}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                    >
                      <Plus size={18} /> Add
                    </button>
                  )}
                </div>
                <div className="space-y-6">
                  {resumeData.projects.map((proj) => (
                    <div key={proj.id} className="relative">
                      {isEditing && (
                        <button
                          onClick={() => removeSection("projects", proj.id)}
                          className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 z-10"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {isEditing ? (
                        <div className="border border-gray-200 rounded-lg p-6 space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <input
                              type="text"
                              placeholder="Project Name *"
                              value={proj.name}
                              onChange={(e) => updateSection("projects", proj.id, "name", e.target.value)}
                              className="md:col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              placeholder="Tech Stack (e.g. React, Node.js, MongoDB)"
                              value={proj.technologies}
                              onChange={(e) => updateSection("projects", proj.id, "technologies", e.target.value)}
                              className="md:col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <label className="text-sm text-gray-600">
                              Start
                              <input
                                type="month"
                                value={proj.startDate || ""}
                                onChange={(e) => updateSection("projects", proj.id, "startDate", e.target.value)}
                                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                            <label className="text-sm text-gray-600">
                              End <span className="text-gray-400">(leave empty if ongoing)</span>
                              <input
                                type="month"
                                min={proj.startDate || undefined}
                                value={proj.endDate || ""}
                                onChange={(e) => updateSection("projects", proj.id, "endDate", e.target.value)}
                                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              />
                            </label>
                            <input
                              type="url"
                              placeholder="Live Demo URL"
                              value={proj.link || ""}
                              onChange={(e) => updateSection("projects", proj.id, "link", e.target.value)}
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="url"
                              placeholder="GitHub Repository URL"
                              value={proj.github || ""}
                              onChange={(e) => updateSection("projects", proj.id, "github", e.target.value)}
                              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <p className="text-xs text-gray-500 -mb-2">{BULLET_HINT}</p>
                          <textarea
                            placeholder={"Built a job portal aggregating 700+ live listings from 5 APIs\nAdded real-time chat with Socket.io for 200+ users"}
                            value={proj.description}
                            onChange={(e) => updateSection("projects", proj.id, "description", e.target.value)}
                            rows="4"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      ) : (
                        <div className="border-l-4 border-purple-500 pl-6">
                          <div className="flex justify-between items-start gap-4">
                            <h4 className="font-semibold text-gray-900 mb-1">
                              {proj.name}
                            </h4>
                            {(proj.startDate || proj.endDate) && (
                              <span className="text-sm text-gray-600 whitespace-nowrap">
                                {dateRange(proj.startDate, proj.endDate, Boolean(proj.startDate) && !proj.endDate)}
                              </span>
                            )}
                          </div>
                          {proj.technologies && (
                            <p className="text-sm text-blue-600 mb-2">
                              {proj.technologies}
                            </p>
                          )}
                          <Bullets text={proj.description} />
                          {(proj.link || proj.github) && (
                            <div className="flex gap-4 mt-2">
                              {proj.link && (
                                <a
                                  href={proj.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                                >
                                  {/github\.com/i.test(proj.link) ? "Code" : "Live Demo"} <ExternalLink size={14} />
                                </a>
                              )}
                              {proj.github && (
                                <a
                                  href={proj.github}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                                >
                                  <Github size={14} /> Code
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {resumeData.projects.length === 0 && !isEditing && (
                    <p className="text-gray-500 text-center py-8">
                      No projects added yet
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Skills */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                    <Award size={20} className="text-blue-600" /> Skills
                  </h3>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 size={18} />
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <div>
                    <SkillInput type="technical" label="Technical Skills" />
                    <SkillInput type="soft" label="Soft Skills" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {resumeData.skills.technical.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Technical
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {resumeData.skills.technical.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-blue-50 text-blue-700 rounded-md text-sm border border-blue-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {resumeData.skills.soft.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Soft Skills
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {resumeData.skills.soft.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-green-50 text-green-700 rounded-md text-sm border border-green-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {resumeData.skills.technical.length === 0 &&
                      resumeData.skills.soft.length === 0 && (
                        <p className="text-gray-500 text-sm">
                          No skills added yet
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Social Links */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide">
                    Links
                  </h3>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 size={18} />
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Linkedin size={16} className="text-gray-400" />
                      <input
                        type="url"
                        placeholder="LinkedIn URL"
                        value={resumeData.personalInfo.linkedin}
                        onChange={(e) =>
                          handlePersonalInfoChange("linkedin", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Github size={16} className="text-gray-400" />
                      <input
                        type="url"
                        placeholder="GitHub URL"
                        value={resumeData.personalInfo.github}
                        onChange={(e) =>
                          handlePersonalInfoChange("github", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe size={16} className="text-gray-400" />
                      <input
                        type="url"
                        placeholder="Portfolio URL"
                        value={resumeData.personalInfo.portfolio}
                        onChange={(e) =>
                          handlePersonalInfoChange("portfolio", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {resumeData.personalInfo.linkedin && (
                      <a
                        href={resumeData.personalInfo.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                      >
                        <Linkedin size={16} /> LinkedIn
                      </a>
                    )}
                    {resumeData.personalInfo.github && (
                      <a
                        href={resumeData.personalInfo.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                      >
                        <Github size={16} /> GitHub
                      </a>
                    )}
                    {resumeData.personalInfo.portfolio && (
                      <a
                        href={resumeData.personalInfo.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                      >
                        <Globe size={16} /> Portfolio
                      </a>
                    )}
                    {!resumeData.personalInfo.linkedin &&
                      !resumeData.personalInfo.github &&
                      !resumeData.personalInfo.portfolio && (
                        <p className="text-gray-500 text-sm">
                          No links added yet
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Certifications */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide">
                    Certifications
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => addSection("certifications")}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Plus size={18} />
                    </button>
                  )}
                </div>
                <div className="space-y-4">
                  {resumeData.certifications.map((cert) => (
                    <div key={cert.id} className="relative">
                      {isEditing && (
                        <button
                          onClick={() =>
                            removeSection("certifications", cert.id)
                          }
                          className="absolute -top-2 -right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 z-10"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                      {isEditing ? (
                        <div className="border border-gray-200 rounded-lg p-4 space-y-3">
                          <input
                            type="text"
                            placeholder="Certification Name"
                            value={cert.name}
                            onChange={(e) =>
                              updateSection(
                                "certifications",
                                cert.id,
                                "name",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Issuer (e.g., Udemy, Coursera)"
                            value={cert.issuer}
                            onChange={(e) =>
                              updateSection(
                                "certifications",
                                cert.id,
                                "issuer",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Date (e.g., Oct 2024 - Nov 2024)"
                            value={cert.date}
                            onChange={(e) =>
                              updateSection(
                                "certifications",
                                cert.id,
                                "date",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Location (e.g., Virtual)"
                            value={cert.location}
                            onChange={(e) =>
                              updateSection(
                                "certifications",
                                cert.id,
                                "location",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                        </div>
                      ) : (
                        <div className="pb-3 border-b border-gray-200 last:border-0">
                          <h4 className="font-medium text-gray-900 text-sm">
                            {cert.name}
                          </h4>
                          <p className="text-xs text-gray-600">
                            {cert.issuer}
                            {cert.location && `, ${cert.location}`}
                          </p>
                          <p className="text-xs text-gray-500">{cert.date}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  {resumeData.certifications.length === 0 && !isEditing && (
                    <p className="text-gray-500 text-sm">
                      No certifications added yet
                    </p>
                  )}
                </div>
              </div>

              {/* Achievements */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide">
                    Achievements
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => addSection("achievements")}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Plus size={18} />
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  {resumeData.achievements.map((ach) => (
                    <div key={ach.id} className="relative">
                      {isEditing && (
                        <button
                          onClick={() => removeSection("achievements", ach.id)}
                          className="absolute -top-2 -right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 z-10"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                      {isEditing ? (
                        <textarea
                          placeholder="Achievement description"
                          value={ach.description}
                          onChange={(e) =>
                            updateSection(
                              "achievements",
                              ach.id,
                              "description",
                              e.target.value
                            )
                          }
                          rows="2"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                      ) : (
                        <div className="flex items-start gap-2">
                          <span className="text-blue-600 mt-1">•</span>
                          <p className="text-sm text-gray-700 flex-1">
                            {ach.description}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                  {resumeData.achievements.length === 0 && !isEditing && (
                    <p className="text-gray-500 text-sm">
                      No achievements added yet
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Save Button - Fixed at bottom when editing */}
          {isEditing && (
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg py-4 z-40">
              <div className="max-w-7xl mx-auto px-6 flex justify-end gap-4">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-8 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                >
                  <Save size={20} /> Save Resume
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
