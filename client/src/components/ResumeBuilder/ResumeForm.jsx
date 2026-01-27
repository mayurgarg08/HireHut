import React, { useState, useEffect } from "react";
import "./ResumeBuilder.css";

const ResumeForm = ({ initialData, onSave, onAutoSave }) => {
  const [resumeData, setResumeData] = useState(
  initialData || {
    personalInfo: { name: "", email: "", phone: "", linkedin: "", github: "" },
    education: [],
    experience: [],
    projects: [],
    skills: [],
  }
);


  // Sync with new props
  useEffect(() => {
    if (initialData) setResumeData(initialData);
  }, [initialData]);

    const handleChange = (section, field, value) => {
    setResumeData((prev) => {
      const updated = {
        ...prev,
        [section]: { ...prev[section], [field]: value },
      };
      onAutoSave && onAutoSave(updated);
      return updated;
    });
  };

  // Helper: add new entry in array section (education, experience, project)
  const addEntry = (section, emptyObj) => {
    setResumeData((prev) => ({
      ...prev,
      [section]: [...prev[section], emptyObj],
    }));
  };

  // Helper: update array item
  const updateArrayItem = (section, index, field, value) => {
    setResumeData((prev) => {
      const updated = [...prev[section]];
      updated[index][field] = value;
      return { ...prev, [section]: updated };
    });
  };

  // Helper: remove entry
  const removeEntry = (section, index) => {
    setResumeData((prev) => {
      const updated = [...prev[section]];
      updated.splice(index, 1);
      return { ...prev, [section]: updated };
    });
  };

  return (
    <div className="resume-form">
      <h2 className="form-title">Personal Information</h2>
      <div className="form-grid">
        <input
          type="text"
          placeholder="Full Name"
          value={resumeData.personalInfo.name || ""}
          onChange={(e) =>
            handleChange("personalInfo", "name", e.target.value)
          }
        />
        <input
          type="email"
          placeholder="Email"
          value={resumeData.personalInfo.email || ""}
          onChange={(e) =>
            handleChange("personalInfo", "email", e.target.value)
          }
        />
        <input
          type="text"
          placeholder="Phone"
          value={resumeData.personalInfo.phone || ""}
          onChange={(e) =>
            handleChange("personalInfo", "phone", e.target.value)
          }
        />
        <input
          type="text"
          placeholder="LinkedIn"
          value={resumeData.personalInfo.linkedin || ""}
          onChange={(e) =>
            handleChange("personalInfo", "linkedin", e.target.value)
          }
        />
        <input
          type="text"
          placeholder="GitHub"
          value={resumeData.personalInfo.github || ""}
          onChange={(e) =>
            handleChange("personalInfo", "github", e.target.value)
          }
        />
      </div>

      {/* ================= EDUCATION SECTION ================= */}
      <h2 className="form-title">Education</h2>
      {resumeData.education.map((edu, index) => (
        <div key={index} className="form-section">
          <input
            type="text"
            placeholder="Institution"
            value={edu.institution || ""}
            onChange={(e) =>
              updateArrayItem("education", index, "institution", e.target.value)
            }
          />
          <input
            type="text"
            placeholder="Degree"
            value={edu.degree || ""}
            onChange={(e) =>
              updateArrayItem("education", index, "degree", e.target.value)
            }
          />
          <input
            type="text"
            placeholder="Year"
            value={edu.year || ""}
            onChange={(e) =>
              updateArrayItem("education", index, "year", e.target.value)
            }
          />
          <button
            type="button"
            className="remove-btn"
            onClick={() => removeEntry("education", index)}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="add-btn"
        onClick={() =>
          addEntry("education", { institution: "", degree: "", year: "" })
        }
      >
        + Add Education
      </button>

      {/* ================= EXPERIENCE SECTION ================= */}
      <h2 className="form-title">Experience</h2>
      {resumeData.experience.map((exp, index) => (
        <div key={index} className="form-section">
          <input
            type="text"
            placeholder="Company"
            value={exp.company || ""}
            onChange={(e) =>
              updateArrayItem("experience", index, "company", e.target.value)
            }
          />
          <input
            type="text"
            placeholder="Role"
            value={exp.role || ""}
            onChange={(e) =>
              updateArrayItem("experience", index, "role", e.target.value)
            }
          />
          <textarea
            placeholder="Description"
            value={exp.description || ""}
            onChange={(e) =>
              updateArrayItem(
                "experience",
                index,
                "description",
                e.target.value
              )
            }
          />
          <input
            type="text"
            placeholder="Duration"
            value={exp.duration || ""}
            onChange={(e) =>
              updateArrayItem("experience", index, "duration", e.target.value)
            }
          />
          <button
            type="button"
            className="remove-btn"
            onClick={() => removeEntry("experience", index)}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="add-btn"
        onClick={() =>
          addEntry("experience", {
            company: "",
            role: "",
            description: "",
            duration: "",
          })
        }
      >
        + Add Experience
      </button>

      {/* ================= PROJECT SECTION ================= */}
      <h2 className="form-title">Projects</h2>
      {resumeData.projects.map((proj, index) => (
        <div key={index} className="form-section">
          <input
            type="text"
            placeholder="Project Title"
            value={proj.title || ""}
            onChange={(e) =>
              updateArrayItem("projects", index, "title", e.target.value)
            }
          />
          <textarea
            placeholder="Description"
            value={proj.description || ""}
            onChange={(e) =>
              updateArrayItem("projects", index, "description", e.target.value)
            }
          />
          <input
            type="text"
            placeholder="Tech Stack"
            value={proj.tech || ""}
            onChange={(e) =>
              updateArrayItem("projects", index, "tech", e.target.value)
            }
          />
          <input
            type="text"
            placeholder="Project Link"
            value={proj.link || ""}
            onChange={(e) =>
              updateArrayItem("projects", index, "link", e.target.value)
            }
          />
          <button
            type="button"
            className="remove-btn"
            onClick={() => removeEntry("projects", index)}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="add-btn"
        onClick={() =>
          addEntry("projects", {
            title: "",
            description: "",
            tech: "",
            link: "",
          })
        }
      >
        + Add Project
      </button>

      {/* ================= SKILLS SECTION ================= */}
      <textarea
  placeholder="Enter skills separated by commas"
  value={Array.isArray(resumeData.skills) ? resumeData.skills.join(", ") : ""}
  onChange={(e) =>
    setResumeData((prev) => ({
      ...prev,
      skills: e.target.value
        ? e.target.value.split(",").map((s) => s.trim())
        : [],
    }))
  }
/>


      {/* ================= SAVE BUTTON ================= */}
      <div style={{ marginTop: "20px", textAlign: "center" }}>
        <button
          type="button"
          className="save-btn"
          onClick={() => onSave(resumeData)}
        >
          💾 Save Resume
        </button>
      </div>
    </div>
  );
};

export default ResumeForm;
