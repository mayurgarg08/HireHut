import React, { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import "./ResumePreview.css";

export default function ResumePreview({ resume }) {
  const previewRef = useRef();

  const handlePrint = useReactToPrint({
    content: () => previewRef.current,
    documentTitle: resume?.personalInfo?.fullName || "Resume",
  });

  if (!resume) return <p>Loading...</p>;

  const {
    personalInfo,
    education,
    experience,
    projects,
    skills,
    certifications,
    achievements,
  } = resume;

  return (
    <div className="resume-preview-container">
      {/* PDF Button */}
      <div className="pdf-btn-wrapper">
        <button className="pdf-btn" onClick={handlePrint}>Download PDF</button>
      </div>

      {/* Printable Area */}
      <div className="resume-preview" ref={previewRef}>

        <div className="header">
          <h1>{personalInfo?.fullName || "Your Name"}</h1>
          <p className="contact">
            {personalInfo?.email}
            {personalInfo?.phone && ` | ${personalInfo.phone}`}
            {personalInfo?.location && ` | ${personalInfo.location}`}
          </p>
          <p className="links">
            {personalInfo?.linkedin && (
              <a href={personalInfo.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            )}
            {personalInfo?.github && (
              <a href={personalInfo.github} target="_blank" rel="noreferrer">GitHub</a>
            )}
            {personalInfo?.portfolio && (
              <a href={personalInfo.portfolio} target="_blank" rel="noreferrer">Portfolio</a>
            )}
          </p>
        </div>

        {personalInfo?.objective && (
          <section>
            <h2>Career Objective</h2>
            <p>{personalInfo.objective}</p>
          </section>
        )}

        {education?.length > 0 && (
          <section>
            <h2>Education</h2>
            {education.map((ed, i) => (
              <div key={i} className="item">
                <strong>{ed.degree}, {ed.field}</strong> - {ed.institution}
                <span className="dates">{ed.startDate} - {ed.endDate}</span>
                {ed.gpa && <p>CGPA / %: {ed.gpa}</p>}
              </div>
            ))}
          </section>
        )}

        {experience?.length > 0 && (
          <section>
            <h2>Experience</h2>
            {experience.map((ex, i) => (
              <div key={i} className="item">
                <strong>{ex.position} - {ex.company}</strong>
                <span className="dates">{ex.startDate} - {ex.current ? "Present" : ex.endDate}</span>
                <p>{ex.description}</p>
                {ex.achievements?.length > 0 && (
                  <ul>
                    {ex.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {projects?.length > 0 && (
          <section>
            <h2>Projects</h2>
            {projects.map((pr, i) => (
              <div key={i} className="item">
                <strong>{pr.name}</strong>{" "}
                {pr.link && <a href={pr.link} target="_blank">(View)</a>}
                <p>{pr.description}</p>
                {pr.technologies && <p><em>Tech Used:</em> {pr.technologies}</p>}
              </div>
            ))}
          </section>
        )}

        {(skills?.technical?.length > 0 || skills?.soft?.length > 0) && (
          <section>
            <h2>Skills</h2>
            <p><strong>Technical:</strong> {skills.technical.join(", ")}</p>
            {skills.soft?.length > 0 && (
              <p><strong>Soft:</strong> {skills.soft.join(", ")}</p>
            )}
          </section>
        )}

        {certifications?.length > 0 && (
          <section>
            <h2>Certifications</h2>
            {certifications.map((c, i) => (
              <p key={i}><strong>{c.name}</strong> - {c.issuer} ({c.date})</p>
            ))}
          </section>
        )}

        {achievements?.length > 0 && (
          <section>
            <h2>Achievements</h2>
            <ul>
              {achievements.map((a, i) => <li key={i}>{a.description}</li>)}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
  