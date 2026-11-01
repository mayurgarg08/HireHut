import { renderResumePdf, resumeFileName } from "../services/resumePdf.js";
import Resume from "../models/Resume.js";
import User from "../models/User.js";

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
    const resume = await Resume.findById(req.params.id).lean();
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    if (resume.user.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${resumeFileName(resume)}"`);
    renderResumePdf(resume, res);
  } catch (err) {
    console.error("downloadResume error", err);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/resume/pdf: renders the resume currently in the editor (saved or not)
export const renderResume = async (req, res) => {
  try {
    const resume = req.body || {};
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${resumeFileName(resume)}"`);
    renderResumePdf(resume, res);
  } catch (err) {
    console.error("renderResume error", err);
    res.status(500).json({ message: "Couldn't generate PDF" });
  }
};
