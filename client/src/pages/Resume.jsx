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
import html2pdf from "html2pdf.js";
import axiosInstance from "../api/axios";
import { useLocation, useNavigate } from "react-router-dom";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";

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
        setResumeData(res.resumes[0]);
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
            description: "",
            link: "",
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

  const handleDownload = async () => {
    const resumeHTML = generateProfessionalResume();

    // create visible wrapper at top-left so html2canvas can render it reliably
    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.left = "0";
    wrapper.style.top = "0";
    wrapper.style.zIndex = "99999";
    wrapper.style.width = "8.5in";
    wrapper.style.background = "#fff";
    wrapper.style.padding = "0.5in";
    wrapper.style.boxSizing = "border-box";
    wrapper.style.color = "#000";
    // slightly offscreen visually without being outside viewport: keep visible but hide by transform after render
    wrapper.style.transform = "translateY(0)";
    wrapper.style.boxShadow = "none";

    const style = document.createElement("style");
    style.innerHTML = `
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body, .resume-wrapper { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; line-height: 1.4; color: #000; }
      .resume-container { max-width: 8.5in; margin: 0 auto; }
      .header { text-align: center; margin-bottom: 16px; border-bottom: 2px solid #000; padding-bottom: 10px; }
      .name { font-size: 24pt; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
      .contact { font-size: 10pt; color: #333; }
      .contact span { margin: 0 8px; }
      .contact a { color: #0066cc; text-decoration: none; }
      .section { margin-bottom: 16px; }
      .section-title { font-size: 12pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1.5px solid #000; padding-bottom: 4px; margin-bottom: 10px; }
      .objective-text { text-align: justify; line-height: 1.5; }
      .edu-item { margin-bottom: 12px; }
      .edu-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
      .edu-degree { font-weight: bold; font-size: 11pt; }
      .edu-institution { font-size: 10pt; font-style: italic; }
      .edu-gpa { font-size: 10pt; }
      .edu-date { font-size: 10pt; font-weight: 600; }
      .exp-item { margin-bottom: 14px; }
      .exp-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
      .exp-title { font-weight: bold; font-size: 11pt; }
      .exp-company { font-size: 10pt; font-style: italic; }
      .exp-date { font-size: 10pt; font-weight: 600; }
      .exp-desc { margin-top: 4px; text-align: justify; }
      .project-item { margin-bottom: 14px; }
      .project-header { margin-bottom: 4px; }
      .project-name { font-weight: bold; font-size: 11pt; display: inline; }
      .project-link { font-size: 9pt; color: #0066cc; margin-left: 8px; }
      .project-tech { font-size: 10pt; font-style: italic; color: #555; margin-top: 2px; }
      .project-desc { margin-top: 4px; text-align: justify; }
      .skills-grid { display: grid; grid-template-columns: 120px 1fr; gap: 8px; }
      .skill-label { font-weight: bold; }
      .skill-list { display: flex; flex-wrap: wrap; gap: 4px; }
      .skill-tag { display: inline-block; padding: 2px 8px; background: #f0f0f0; border: 1px solid #ddd; border-radius: 3px; font-size: 10pt; }
      .cert-item { margin-bottom: 10px; }
      .cert-header { display: flex; justify-content: space-between; }
      .cert-name { font-weight: bold; font-size: 10.5pt; }
      .cert-issuer { font-size: 10pt; font-style: italic; }
      .cert-date { font-size: 10pt; }
      .achievement-item { margin-bottom: 6px; padding-left: 16px; position: relative; }
      .achievement-item:before { content: '•'; position: absolute; left: 0; font-weight: bold; }
      .links-section { display: flex; gap: 20px; justify-content: center; margin-top: 8px; font-size: 10pt; }
      .link-item { display: flex; align-items: center; gap: 4px; }
      .link-item a { color: #0066cc; text-decoration: none; }
    `;
    wrapper.appendChild(style);

    const content = document.createElement("div");
    content.className = "resume-wrapper";
    content.innerHTML = resumeHTML;
    wrapper.appendChild(content);

    // add to DOM and force reflow
    document.body.appendChild(wrapper);

    // wait a bit for fonts/images/layout to settle
    await new Promise((r) => setTimeout(r, 300));

    const filename =
      (resumeData.personalInfo.fullName || "resume")
        .trim()
        .replace(/\s+/g, "_")
        .toLowerCase() + ".pdf";

    const opt = {
      margin: [0.5, 0.5, 0.5, 0.5],
      filename,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
    };

    try {
      await html2pdf().set(opt).from(content).save();
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("❌ Failed to generate PDF. Check console for details.");
    } finally {
      wrapper.remove();
    }
  };

  const generateProfessionalResume = () => {
    const {
      personalInfo,
      education,
      experience,
      projects,
      skills,
      certifications,
      achievements,
    } = resumeData;

    return `
      <div class="resume-container">
        <!-- Header -->
        <div class="header">
          <div class="name">${personalInfo.fullName || "Your Name"}</div>
          <div class="contact">
            ${personalInfo.email ? `<span>${personalInfo.email}</span>` : ""}
            ${personalInfo.phone ? `<span>| ${personalInfo.phone}</span>` : ""}
            ${
              personalInfo.location
                ? `<span>| ${personalInfo.location}</span>`
                : ""
            }
          </div>
          ${
            personalInfo.linkedin ||
            personalInfo.github ||
            personalInfo.portfolio
              ? `
            <div class="links-section">
              ${
                personalInfo.github
                  ? `<div class="link-item"><a href="${personalInfo.github}">GitHub ↗</a></div>`
                  : ""
              }
              ${
                personalInfo.linkedin
                  ? `<div class="link-item"><a href="${personalInfo.linkedin}">LinkedIn ↗</a></div>`
                  : ""
              }
              ${
                personalInfo.portfolio
                  ? `<div class="link-item"><a href="${personalInfo.portfolio}">Portfolio ↗</a></div>`
                  : ""
              }
            </div>
          `
              : ""
          }
        </div>

        <!-- Career Objective -->
        ${
          personalInfo.objective
            ? `
          <div class="section">
            <div class="section-title">Career Objective</div>
            <div class="objective-text">${personalInfo.objective}</div>
          </div>
        `
            : ""
        }

        <!-- Education -->
        ${
          education.length > 0
            ? `
          <div class="section">
            <div class="section-title">Education</div>
            ${education
              .map(
                (edu) => `
              <div class="edu-item">
                <div class="edu-header">
                  <div>
                    <div class="edu-degree">${edu.degree}${
                  edu.field ? `, ${edu.field}` : ""
                }</div>
                    <div class="edu-institution">${edu.institution}</div>
                    ${
                      edu.gpa
                        ? `<div class="edu-gpa">${
                            edu.gpa.includes("GPA") || edu.gpa.includes("CGPA")
                              ? edu.gpa
                              : `CGPA: ${edu.gpa}`
                          }</div>`
                        : ""
                    }
                  </div>
                  <div class="edu-date">${edu.startDate}${
                  edu.endDate ? ` - ${edu.endDate}` : ""
                }</div>
                </div>
                ${edu.description ? `<div>${edu.description}</div>` : ""}
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }

        <!-- Trainings/Certifications -->
        ${
          certifications.length > 0
            ? `
          <div class="section">
            <div class="section-title">Trainings / Certifications</div>
            ${certifications
              .map(
                (cert) => `
              <div class="cert-item">
                <div class="cert-header">
                  <div>
                    <div class="cert-name">${cert.name}</div>
                    <div class="cert-issuer">${cert.issuer}${
                  cert.location ? `, ${cert.location}` : ""
                }</div>
                  </div>
                  <div class="cert-date">${cert.date}</div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }

        <!-- Skills -->
        ${
          skills.technical.length > 0 || skills.soft.length > 0
            ? `
          <div class="section">
            <div class="section-title">Skills</div>
            <div class="skills-grid">
              ${
                skills.technical.length > 0
                  ? `
                <div class="skill-label">Technical:</div>
                <div class="skill-list">
                  ${skills.technical
                    .map((skill) => `<span class="skill-tag">${skill}</span>`)
                    .join("")}
                </div>
              `
                  : ""
              }
              ${
                skills.soft.length > 0
                  ? `
                <div class="skill-label">Soft Skills:</div>
                <div class="skill-list">
                  ${skills.soft
                    .map((skill) => `<span class="skill-tag">${skill}</span>`)
                    .join("")}
                </div>
              `
                  : ""
              }
            </div>
          </div>
        `
            : ""
        }

        <!-- Projects -->
        ${
          projects.length > 0
            ? `
          <div class="section">
            <div class="section-title">Projects</div>
            ${projects
              .map(
                (proj) => `
              <div class="project-item">
                <div class="project-header">
                  <span class="project-name">${proj.name}</span>
                  ${
                    proj.link
                      ? `<a href="${proj.link}" class="project-link">↗</a>`
                      : ""
                  }
                </div>
                ${
                  proj.technologies
                    ? `<div class="project-tech">Tech Stack: ${proj.technologies}</div>`
                    : ""
                }
                ${
                  proj.description
                    ? `<div class="project-desc">${proj.description}</div>`
                    : ""
                }
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }

        <!-- Experience -->
        ${
          experience.length > 0
            ? `
          <div class="section">
            <div class="section-title">Work Experience</div>
            ${experience
              .map(
                (exp) => `
              <div class="exp-item">
                <div class="exp-header">
                  <div>
                    <div class="exp-title">${exp.position}</div>
                    <div class="exp-company">${exp.company}</div>
                  </div>
                  <div class="exp-date">${exp.startDate}${
                  exp.current
                    ? " - Present"
                    : exp.endDate
                    ? ` - ${exp.endDate}`
                    : ""
                }</div>
                </div>
                ${
                  exp.description
                    ? `<div class="exp-desc">${exp.description}</div>`
                    : ""
                }
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }

        <!-- Achievements -->
        ${
          achievements.length > 0
            ? `
          <div class="section">
            <div class="section-title">Achievements</div>
            ${achievements
              .map(
                (ach) => `
              <div class="achievement-item">${ach.description}</div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }
      </div>
    `;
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

              {/* Career Objective */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 uppercase tracking-wide">
                    Career Objective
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
                    placeholder="Write your career objective..."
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
                      "Add your career objective..."}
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
                              placeholder="Start Date"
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
                              placeholder="End Date"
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
                          <textarea
                            placeholder="Job Description & Responsibilities"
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
                              <p className="text-gray-700">{exp.company}</p>
                            </div>
                            <span className="text-sm text-gray-600 whitespace-nowrap ml-4">
                              {exp.startDate} -{" "}
                              {exp.current ? "Present" : exp.endDate}
                            </span>
                          </div>
                          {exp.description && (
                            <p className="text-gray-600 mt-2">
                              {exp.description}
                            </p>
                          )}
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
                          <input
                            type="text"
                            placeholder="Project Name"
                            value={proj.name}
                            onChange={(e) =>
                              updateSection(
                                "projects",
                                proj.id,
                                "name",
                                e.target.value
                              )
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="Technologies (e.g., React, Node.js, MongoDB)"
                            value={proj.technologies}
                            onChange={(e) =>
                              updateSection(
                                "projects",
                                proj.id,
                                "technologies",
                                e.target.value
                              )
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                          <textarea
                            placeholder="Project Description"
                            value={proj.description}
                            onChange={(e) =>
                              updateSection(
                                "projects",
                                proj.id,
                                "description",
                                e.target.value
                              )
                            }
                            rows="3"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="url"
                            placeholder="Project Link (GitHub/Live)"
                            value={proj.link}
                            onChange={(e) =>
                              updateSection(
                                "projects",
                                proj.id,
                                "link",
                                e.target.value
                              )
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      ) : (
                        <div className="border-l-4 border-purple-500 pl-6">
                          <h4 className="font-semibold text-gray-900 mb-1">
                            {proj.name}
                          </h4>
                          <p className="text-sm text-blue-600 mb-2">
                            {proj.technologies}
                          </p>
                          <p className="text-gray-600">{proj.description}</p>
                          {proj.link && (
                            <a
                              href={proj.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline mt-2 inline-flex items-center gap-1"
                            >
                              View Project <ExternalLink size={14} />
                            </a>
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
