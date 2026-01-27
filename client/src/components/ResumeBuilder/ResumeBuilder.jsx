import React, { useEffect, useState } from "react";
import ResumeForm from "./ResumeForm";
import ResumePreview from "./ResumePreview";
import "./ResumeBuilder.css";
import {
  fetchMyResumes,
  createOrUpdateResume,
  deleteResumeById,
} from "../../api/resume";

export default function ResumeBuilder() {
  const [mode, setMode] = useState("edit");
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMyResumes();
  }, []);

  const loadMyResumes = async () => {
    setLoading(true);
    const res = await fetchMyResumes();
    if (res && res.success) {
      setResumes(res.resumes);
      if (res.resumes.length) setSelectedResume(res.resumes[0]);
    }
    setLoading(false);
  };

  const handleSave = async (resumeData) => {
    setLoading(true);
    const payload = selectedResume
      ? { resumeId: selectedResume._id, data: resumeData }
      : resumeData;

    const res = await createOrUpdateResume(payload);
    if (res && res.success) {
      await loadMyResumes();
      setSelectedResume(res.resume);
      alert("Resume saved ✅");
    } else {
      alert("Save failed");
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resume?")) return;
    setLoading(true);
    await deleteResumeById(id);
    await loadMyResumes();
    setSelectedResume(null);
    setLoading(false);
  };

  return (
    <div className="hirehut-resume-root">
      <div className="hirehut-resume-header">
        <h1>HireHut Resume</h1>
        <p className="subtitle">
          Create and manage professional resumes to apply for jobs and
          internships.
        </p>
        <div className="hirehut-resume-actions">
          <button
            onClick={() => setMode("edit")}
            className={mode === "edit" ? "active" : ""}
          >
            Edit
          </button>
          <button
            onClick={() => setMode("preview")}
            className={mode === "preview" ? "active" : ""}
          >
            Preview
          </button>
          <button onClick={loadMyResumes}>Refresh</button>
        </div>
      </div>

      <div className="hirehut-resume-body">
        <aside className="resume-sidebar">
          <div className="list-header">
            <strong>Your Resumes</strong>
            <button onClick={() => setSelectedResume(null)}>+ New</button>
          </div>
          {loading && <div className="muted">Loading...</div>}
          {!loading && resumes.length === 0 && (
            <div className="muted">No saved resumes yet</div>
          )}
          <ul className="resume-list">
            {resumes.map((r) => (
              <li
                key={r._id}
                onClick={() => setSelectedResume(r)}
                className={
                  selectedResume && selectedResume._id === r._id
                    ? "selected"
                    : ""
                }
              >
                <div className="title">
                  {r.personalInfo?.name || "Untitled Resume"}
                </div>
                <div className="meta">
                  {new Date(r.updatedAt).toLocaleString()}
                </div>
                <div className="row-actions">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedResume(r);
                      setMode("edit");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(r._id);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <main className="resume-main">
          {mode === "edit" ? (
            <ResumeForm
              initialData={
                selectedResume || {
                  personalInfo: {
                    name: "",
                    email: "",
                    phone: "",
                    linkedin: "",
                    github: "",
                  },
                  education: [],
                  experience: [],
                  projects: [],
                  skills: [],
                }
              }
              onSave={handleSave}
            />
          ) : (
            <ResumePreview data={selectedResume || null} />
          )}
        </main>
      </div>
    </div>
  );
}
