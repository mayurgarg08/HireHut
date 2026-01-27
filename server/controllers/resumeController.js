import Resume from "../models/Resume.js";
import User from "../models/User.js";
import PDFDocument from "pdfkit";

function calculateResumeProgress(resume) {
  let score = 0;
  let total = 7;

  if (resume.personalInfo?.fullName) score++;
  if (resume.personalInfo?.email) score++;
  if (resume.education?.length) score++;
  if (resume.experience?.length) score++;
  if (resume.projects?.length) score++;
  if (resume.skills?.technical?.length) score++;
  if (resume.personalInfo?.objective) score++;

  return Math.round((score / total) * 100);
}

export const createOrUpdateResume = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const payload = req.body || {};
    const resumeId = payload._id || payload.resumeId;

    // ✅ UPDATE RESUME
    if (resumeId) {
      const updateData = { ...payload };
      delete updateData._id;
      delete updateData.resumeId;

      const updated = await Resume.findOneAndUpdate(
        { _id: resumeId, user: userId },
        { $set: updateData },
        { new: true }
      );

      if (!updated)
        return res.status(404).json({ success: false, message: "Resume not found" });

      // ✅ Update progress
      const progress = calculateResumeProgress(updated);
      await User.findByIdAndUpdate(userId, { resumeProgress: progress });

      return res.json({ success: true, resume: updated });
    }

    // ✅ CREATE NEW RESUME
    const createData = { ...payload };
    delete createData._id;
    delete createData.resumeId;

    const newResume = new Resume({ user: userId, ...createData });
    await newResume.save();

    // ✅ Update progress
    const progress = calculateResumeProgress(newResume);
    await User.findByIdAndUpdate(userId, { resumeProgress: progress });

    return res.json({ success: true, resume: newResume });

  } catch (err) {
    console.error("createOrUpdateResume error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Get all resumes for current user
export const getMyResumes = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const resumes = await Resume.find({ user: userId }).sort({ updatedAt: -1 });
    return res.json({ success: true, resumes });
  } catch (err) {
    console.error("getMyResumes error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Get resume by ID
export const getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: "Not found" });

    if (req.user && req.user.id && resume.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    return res.json({ success: true, resume });
  } catch (err) {
    console.error("getResumeById error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Delete resume
export const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: "Not found" });
    if (resume.user.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    await resume.remove();
    return res.json({ success: true });
  } catch (err) {
    console.error("deleteResume error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Download resume as PDF (simple layout)
export const downloadResume = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    if (resume.user.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=resume-${resume._id}.pdf`
    );
    doc.pipe(res);

    const p = resume.personalInfo || {};
    doc.fontSize(20).text(p.fullName || "Resume", { underline: true });
    doc.moveDown();
    if (p.objective) {
      doc.fontSize(12).text("Objective", { bold: true });
      doc.fontSize(10).text(p.objective);
      doc.moveDown();
    }

    if (resume.experience && resume.experience.length) {
      doc.fontSize(12).text("Experience");
      resume.experience.forEach((exp) => {
        doc
          .fontSize(11)
          .text(`${exp.position || ""} — ${exp.company || ""}`, {
            continued: false,
          });
        if (exp.startDate || exp.endDate)
          doc
            .fontSize(10)
            .text(`${exp.startDate || ""} — ${exp.endDate || ""}`);
        if (exp.description) doc.fontSize(10).text(exp.description);
        doc.moveDown(0.5);
      });
      doc.moveDown();
    }

    if (resume.education && resume.education.length) {
      doc.fontSize(12).text("Education");
      resume.education.forEach((edu) => {
        doc.fontSize(11).text(`${edu.degree || ""} — ${edu.institution || ""}`);
        if (edu.startDate || edu.endDate)
          doc
            .fontSize(10)
            .text(`${edu.startDate || ""} — ${edu.endDate || ""}`);
        if (edu.description) doc.fontSize(10).text(edu.description);
        doc.moveDown(0.5);
      });
      doc.moveDown();
    }

    if (resume.skills) {
      doc.fontSize(12).text("Skills");
      const tech = (resume.skills.technical || []).join(", ");
      const soft = (resume.skills.soft || []).join(", ");
      if (tech) doc.fontSize(10).text(`Technical: ${tech}`);
      if (soft) doc.fontSize(10).text(`Soft: ${soft}`);
      doc.moveDown();
    }

    doc.end();
  } catch (err) {
    console.error("downloadResume error", err);
    res.status(500).json({ message: "Server error" });
  }
};
