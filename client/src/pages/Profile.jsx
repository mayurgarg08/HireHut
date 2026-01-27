//current - original code with problems
import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  Edit2,
  Download,
  Mail,
  Phone,
  MapPin,
  Settings,
  Trash2,
  Linkedin,
  Github,
  Globe,
  Plus,
  X,
  Save,
  Award,
  GraduationCap,
  Upload,
  Users,
  Calendar,
  FileText,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { useNavigate } from "react-router-dom";
import html2pdf from "html2pdf.js";

const MyProfile = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [isEditingTagline, setIsEditingTagline] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSocialLinksModal, setShowSocialLinksModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [connectionsCount, setConnectionsCount] = useState(0);
  const [resumeData, setResumeData] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const fileInputRef = useRef(null);
  const bannerInputRef = useRef(null);
  const certInputRef = useRef(null);
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    tagline: "",
    summary: "",
    skills: [],
    socialLinks: { linkedin: "", github: "", portfolio: "" },
    education: {
      highSchool: { school: "", year: "", percentage: "" },
      intermediate: { school: "", year: "", percentage: "" },
      graduation: { college: "", degree: "", year: "", cgpa: "" },
    },
    certifications: [],
  });

  const handleSkillAdd = async () => {
    if (!newSkill.trim()) return;
    const updatedSkills = [...(profileData.skills || []), newSkill.trim()];
    try {
      const res = await axiosInstance.put("/profile/update", {
        skills: updatedSkills,
      });
      setProfileData((prev) => ({ ...res.data.data }));
      setNewSkill("");
      setIsAddingSkill(false);
    } catch (err) {
      console.log(err);
    }
  };

  const handleSkillRemove = async (skill) => {
    const updatedSkills = (profileData.skills || []).filter((s) => s !== skill);
    try {
      const res = await axiosInstance.put("/profile/update", {
        skills: updatedSkills,
      });
      setProfileData((prev) => ({ ...res.data.data }));
    } catch (err) {
      console.log(err);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await axiosInstance.delete("/users/delete-account");
      localStorage.removeItem("token");
      alert("Account Deleted successfully ✅");
      navigate("/login");
    } catch (err) {
      alert("Error deleting account");
    }
  };

  const handleSummarySave = async () => {
    try {
      const res = await axiosInstance.put("/profile/update", {
        summary: editForm.summary,
      });
      setProfileData((prev) => ({ ...res.data.data }));
      setIsEditingSummary(false);
    } catch (err) {
      console.log(err);
    }
  };

  const handleTaglineSave = async () => {
    try {
      const res = await axiosInstance.put("/profile/update", {
        tagline: editForm.tagline,
      });
      setProfileData((prev) => ({ ...res.data.data }));
      setIsEditingTagline(false);
    } catch (err) {
      console.log(err);
    }
  };

  const handleEducationSave = async () => {
    try {
      const res = await axiosInstance.put("/profile/update", {
        education: editForm.education,
      });
      setProfileData((prev) => ({ ...res.data.data }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSocialLinksSave = async () => {
    try {
      const res = await axiosInstance.put("/profile/update", {
        socialLinks: editForm.socialLinks,
      });
      setProfileData((prev) => ({ ...res.data.data }));
      setShowSocialLinksModal(false);
      alert("Social links updated!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleBasicInfoSave = async () => {
    try {
      const res = await axiosInstance.put("/profile/update", {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        location: editForm.location,
      });
      setProfileData((prev) => ({
        ...res.data.data,
        resumeProgress: prev?.resumeProgress ?? res.data.data.resumeProgress,
      }));
      setIsEditingBasicInfo(false);
    } catch (err) {
      console.log(err);
    }
  };

  const handleCertificationUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("certification", file);

    try {
      const uploadRes = await axiosInstance.post(
        "/users/upload-certification",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      const newCert = {
        name: file.name.replace(/\.[^/.]+$/, ""),
        file: uploadRes.data.url,
        uploadedAt: new Date().toISOString(),
      };

      const updatedCerts = [...(profileData.certifications || []), newCert];
      const res = await axiosInstance.put("/profile/update", {
        certifications: updatedCerts,
      });
      setProfileData((prev) => ({ ...res.data.data }));
    } catch (err) {
      console.error("Upload Error:", err);
      alert("Failed to add certification");
    }
  };

  const handleRemoveCertification = async (index) => {
    const updatedCerts = (profileData.certifications || []).filter(
      (_, i) => i !== index,
    );
    try {
      const res = await axiosInstance.put("/profile/update", {
        certifications: updatedCerts,
      });
      setProfileData((prev) => ({ ...res.data.data }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangePassword = async () => {
    try {
      await axiosInstance.post("/users/change-password", {
        oldPassword,
        newPassword,
      });
      alert("Password updated successfully ✅");
      setShowPasswordModal(false);
      setOldPassword("");
      setNewPassword("");
    } catch (error) {
      alert(error.response?.data?.message || "Error updating password");
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("profilePicture", file);

    try {
      const response = await axiosInstance.post(
        "/users/upload-profile-picture",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (response.data.data) {
        setProfileData(response.data.data);
        setEditForm(response.data.data);
      }
    } catch (err) {
      console.error("Profile picture upload error:", err);
      alert("Failed to upload profile picture");
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("bannerImage", file);

    try {
      const response = await axiosInstance.post(
        "/users/upload-banner",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (response.data.data) {
        setProfileData(response.data.data);
        setEditForm(response.data.data);
      }
    } catch (err) {
      console.error("Banner upload error:", err);
      alert("Failed to upload banner");
    }
  };

  const fetchConnections = async () => {
    try {
      const res = await axiosInstance.get("/connections/me");
      setConnectionsCount(res.data.data?.length || 0);
    } catch (err) {
      console.error("Connections fetch error:", err);
    }
  };

  const fetchResumeData = async () => {
    try {
      const res = await axiosInstance.get("/resume/me");
      if (res.data.resumes && res.data.resumes.length > 0) {
        setResumeData(res.data.resumes[0]);
      }
    } catch (err) {
      console.error("Resume fetch error:", err);
    }
  };

  const handleDirectDownload = async () => {
    if (!resumeData) {
      alert("No resume found. Please create one first.");
      return;
    }

    const resumeHTML = generateProfessionalResume(resumeData);
    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.left = "0";
    wrapper.style.top = "0";
    wrapper.style.zIndex = "99999";
    wrapper.style.width = "8.5in";
    wrapper.style.background = "#fff";
    wrapper.style.padding = "0.5in";

    const style = document.createElement("style");
    style.innerHTML = `* { margin: 0; padding: 0; box-sizing: border-box; }`;
    wrapper.appendChild(style);

    const content = document.createElement("div");
    content.innerHTML = resumeHTML;
    wrapper.appendChild(content);

    document.body.appendChild(wrapper);
    await new Promise((r) => setTimeout(r, 300));

    const filename = `${profileData.name || "resume"}_resume.pdf`;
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
      alert("❌ Failed to generate PDF");
    } finally {
      wrapper.remove();
    }
  };

  const generateProfessionalResume = (resume) => {
    const { personalInfo } = resume;
    return `<div style="max-width: 8.5in; margin: 0 auto; font-family: Arial;">
      <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px;">
        <h1 style="font-size: 24pt; font-weight: bold;">${personalInfo?.fullName || "Your Name"}</h1>
        <p>${personalInfo?.email || ""} | ${personalInfo?.phone || ""}</p>
      </div>
    </div>`;
  };

  const fetchProfile = async () => {
    try {
      const res = await axiosInstance.get("/profile/me");
      const profile = {
        ...res.data.data,
        skills: res.data.data.skills || [],
        socialLinks: res.data.data.socialLinks || {},
        education: res.data.data.education || {
          highSchool: {},
          intermediate: {},
          graduation: {},
        },
        certifications: res.data.data.certifications || [],
      };
      setProfileData(profile);
      setEditForm(profile);
    } catch (err) {
      console.error("Profile load error:", err);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchConnections();
    fetchResumeData();
  }, []);

  if (!profileData)
    return <div className="p-10 text-center text-lg">Loading...</div>;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <SideNav isOpen={isOpen} />
      <main
        className={`flex-1 transition-all duration-300 ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="max-w-4xl mx-auto px-3 py-8 space-y-6">
          {/* Banner & Profile Header */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
            {/* Banner Section - Reduced Height */}
            <div className="relative h-52">
              {profileData?.bannerImage ? (
                <>
                  <img
                    src={profileData.bannerImage}
                    alt="Banner"
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => bannerInputRef.current?.click()}
                    className="absolute top-4 right-4 bg-white p-2 rounded-full shadow-lg hover:bg-gray-100"
                  >
                    <Camera className="w-4 h-4 text-gray-700" />
                  </button>
                </>
              ) : (
                <div
                  className="w-full h-full bg-white flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition border-b border-gray-200"
                  onClick={() => bannerInputRef.current?.click()}
                >
                  <Camera className="w-10 h-10 text-gray-400 mb-2" />
                  <p className="text-gray-500 font-medium text-sm">
                    Add Your Profile Banner
                  </p>
                </div>
              )}
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleBannerUpload}
                className="hidden"
              />
            </div>

            {/* Profile Info Section */}
            <div className="px-4 pb-4">
              <div className="flex flex-col md:flex-row md:items-start gap-6">
                {/* Profile Picture - 75% overlapping banner */}
                <div className="relative flex-shrink-0 -mt-16">
                  <div className="w-40 h-40 rounded-full bg-white border-4 border-white shadow-xl overflow-hidden">
                    {profileData?.profilePicture ? (
                      <img
                        src={profileData.profilePicture}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-4xl font-bold">
                        {profileData.name?.charAt(0) || "U"}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-1 right-1 bg-blue-600 p-2 rounded-full text-white hover:bg-blue-700 shadow-lg"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Name and Info */}
                <div className="flex-1 pt-4">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <h1 className="text-2xl font-bold text-gray-900 mb-1">
                        {profileData.name}
                      </h1>

                      {isEditingTagline ? (
                        <div className="flex items-center gap-2 mb-2">
                          <input
                            type="text"
                            value={editForm.tagline}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                tagline: e.target.value,
                              })
                            }
                            className="flex-1 px-3 py-1 border border-gray-300 rounded-lg"
                          />
                          <button
                            onClick={handleTaglineSave}
                            className="text-green-600"
                          >
                            <Save className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setIsEditingTagline(false)}
                            className="text-red-600"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 mb-2">
                          <p className="text-base text-gray-700">
                            {profileData.tagline ||
                              "Add your professional tagline"}
                          </p>
                          <button
                            onClick={() => setIsEditingTagline(true)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-gray-600 mb-3 text-sm">
                        <MapPin size={14} />
                        <span>{profileData.location || "Add location"}</span>
                      </div>

                      <button
                        onClick={() => navigate("/connections")}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm mb-3"
                      >
                        <Users size={16} />
                        <span>{connectionsCount} connections</span>
                      </button>
                    </div>

                    {/* Social Links - Right Side */}
                    <div className="flex gap-2">
                      {profileData.socialLinks?.linkedin ? (
                        <a
                          href={profileData.socialLinks.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          <Linkedin className="w-5 h-5" />
                        </a>
                      ) : (
                        <button
                          onClick={() => setShowSocialLinksModal(true)}
                          className="p-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300"
                        >
                          <Linkedin className="w-5 h-5" />
                        </button>
                      )}

                      {profileData.socialLinks?.github ? (
                        <a
                          href={profileData.socialLinks.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-gray-800 text-white rounded-lg hover:opacity-80"
                        >
                          <Github className="w-5 h-5" />
                        </a>
                      ) : (
                        <button
                          onClick={() => setShowSocialLinksModal(true)}
                          className="p-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300"
                        >
                          <Github className="w-5 h-5" />
                        </button>
                      )}

                      {profileData.socialLinks?.portfolio ? (
                        <a
                          href={profileData.socialLinks.portfolio}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                        >
                          <Globe className="w-5 h-5" />
                        </a>
                      ) : (
                        <button
                          onClick={() => setShowSocialLinksModal(true)}
                          className="p-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300"
                        >
                          <Globe className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Resume Progress */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" />
                Resume Completion
              </h3>
              <span className="text-2xl font-bold text-blue-600">
                {profileData.resumeProgress || 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${profileData.resumeProgress || 0}%` }}
              ></div>
            </div>
          </div>

          {/* About/Summary */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">About</h3>
              <button
                onClick={() => setIsEditingSummary(!isEditingSummary)}
                className="text-blue-600"
              >
                <Edit2 className="w-5 h-5" />
              </button>
            </div>
            {isEditingSummary ? (
              <div>
                <textarea
                  value={editForm.summary}
                  onChange={(e) =>
                    setEditForm({ ...editForm, summary: e.target.value })
                  }
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleSummarySave}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingSummary(false)}
                    className="px-6 py-2 border rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-gray-700 leading-relaxed">
                {profileData.summary || "Add your professional summary..."}
              </p>
            )}
          </div>

          {/* Education Section */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-600" />
                Education
              </h3>
            </div>
            <div className="space-y-6">
              {/* Graduation */}
              <div className="border-l-4 border-blue-500 pl-4">
                <h4 className="font-semibold text-gray-900 mb-3">Graduation</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="College/University"
                    value={editForm.education?.graduation?.college || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          graduation: {
                            ...editForm.education?.graduation,
                            college: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Degree (e.g., B.Tech CSE)"
                    value={editForm.education?.graduation?.degree || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          graduation: {
                            ...editForm.education?.graduation,
                            degree: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Year (e.g., 2023-2027)"
                    value={editForm.education?.graduation?.year || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          graduation: {
                            ...editForm.education?.graduation,
                            year: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="CGPA/Percentage"
                    value={editForm.education?.graduation?.cgpa || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          graduation: {
                            ...editForm.education?.graduation,
                            cgpa: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {profileData.education?.graduation?.college && (
                  <div className="mt-3 text-sm text-gray-700">
                    <p className="font-medium">
                      {profileData.education.graduation.degree}
                    </p>
                    <p>{profileData.education.graduation.college}</p>
                    <p className="text-gray-600">
                      {profileData.education.graduation.year} • CGPA:{" "}
                      {profileData.education.graduation.cgpa}
                    </p>
                  </div>
                )}
              </div>

              {/* Intermediate */}
              <div className="border-l-4 border-green-500 pl-4">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Intermediate (12th)
                </h4>
                <div className="grid md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="School Name"
                    value={editForm.education?.intermediate?.school || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          intermediate: {
                            ...editForm.education?.intermediate,
                            school: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={editForm.education?.intermediate?.year || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          intermediate: {
                            ...editForm.education?.intermediate,
                            year: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Percentage"
                    value={editForm.education?.intermediate?.percentage || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          intermediate: {
                            ...editForm.education?.intermediate,
                            percentage: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {profileData.education?.intermediate?.school && (
                  <div className="mt-3 text-sm text-gray-700">
                    <p>{profileData.education.intermediate.school}</p>
                    <p className="text-gray-600">
                      {profileData.education.intermediate.year} •{" "}
                      {profileData.education.intermediate.percentage}%
                    </p>
                  </div>
                )}
              </div>

              {/* High School */}
              <div className="border-l-4 border-purple-500 pl-4">
                <h4 className="font-semibold text-gray-900 mb-3">
                  High School (10th)
                </h4>
                <div className="grid md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="School Name"
                    value={editForm.education?.highSchool?.school || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          highSchool: {
                            ...editForm.education?.highSchool,
                            school: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={editForm.education?.highSchool?.year || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          highSchool: {
                            ...editForm.education?.highSchool,
                            year: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Percentage"
                    value={editForm.education?.highSchool?.percentage || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        education: {
                          ...editForm.education,
                          highSchool: {
                            ...editForm.education?.highSchool,
                            percentage: e.target.value,
                          },
                        },
                      })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {profileData.education?.highSchool?.school && (
                  <div className="mt-3 text-sm text-gray-700">
                    <p>{profileData.education.highSchool.school}</p>
                    <p className="text-gray-600">
                      {profileData.education.highSchool.year} •{" "}
                      {profileData.education.highSchool.percentage}%
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleEducationSave}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Save Education
              </button>
            </div>
          </div>

          {/* Skills Section */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <h3 className="text-xl font-semibold mb-4">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {(profileData?.skills || []).map((skill, index) => (
                <span
                  key={index}
                  className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium flex items-center gap-2 group"
                >
                  {skill}
                  <button
                    onClick={() => handleSkillRemove(skill)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {isAddingSkill ? (
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSkillAdd()}
                    autoFocus
                    placeholder="Type skill..."
                    className="px-3 py-1 w-32 border border-blue-400 rounded-full text-sm outline-blue-600"
                  />
                  <button
                    onClick={() => setIsAddingSkill(false)}
                    className="text-red-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsAddingSkill(true)}
                  className="px-4 py-2 border-2 border-dashed border-blue-300 text-blue-600 rounded-full text-sm font-medium hover:bg-blue-50 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Add Skill
                </button>
              )}
            </div>
          </div>

          {/* Certifications Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between p-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Award className="text-blue-600 w-5 h-5" />
                Licenses & Certifications
              </h3>
              <button
                onClick={() => certInputRef.current?.click()}
                className="text-blue-600 font-medium hover:underline"
              >
                + Add
              </button>
              <input
                ref={certInputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={handleCertificationUpload}
                className="hidden"
              />
            </div>

            {(profileData.certifications || []).map((cert, index) => (
              <div
                key={index}
                className="flex gap-4 px-4 py-4 border-t hover:bg-gray-50"
              >
                {/* Preview */}
                <div
                  className="w-32 h-20 rounded-md overflow-hidden bg-gray-100 cursor-pointer"
                  onClick={() => setPreviewImage(cert.file)}
                >
                  {cert.file.match(/\.(jpg|jpeg|png)$/) ? (
                    <img
                      src={cert.file}
                      alt={cert.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="w-8 h-8 text-blue-600" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <h4 className="font-semibold">{cert.name}</h4>
                  <p className="text-sm text-gray-600">
                    Issued{" "}
                    {new Date(cert.uploadedAt).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <button
                  onClick={() => handleRemoveCertification(index)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          {previewImage && (
            <div
              className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50"
              onClick={() => setPreviewImage(null)}
            >
              <img
                src={previewImage}
                alt="Preview"
                className="max-w-[70%] max-h-[70%] rounded-lg shadow-xl"
              />
            </div>
          )}

          {/* Resume Section - Reduced Height */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Resume
            </h3>
            <div className="flex flex-col gap-4">
              {resumeData && (
                <div className="flex items-center gap-3 px-5 py-3 bg-blue-50 rounded-lg border border-blue-200">
                  <Calendar className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Last Updated
                    </p>
                    <p className="text-sm text-gray-600">
                      {resumeData.updatedAt
                        ? new Date(resumeData.updatedAt).toLocaleDateString()
                        : "Never"}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 w-full">
                <button
                  onClick={() => navigate("/resume")}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 font-medium flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Resume
                </button>
                <button
                  onClick={handleDirectDownload}
                  className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
            </div>
          </div>

          {/* Account Settings */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Account Settings
            </h3>
            <div className="grid md:grid-cols-2 gap-3">
              <button
                className="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center justify-between"
                onClick={() => setShowPasswordModal(true)}
              >
                <span>Change Password</span>
                <Edit2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowDeleteModal(true)}
                className="w-full px-4 py-3 text-left border border-red-300 text-red-600 rounded-lg hover:bg-red-50 flex items-center justify-between"
              >
                <span>Delete Account</span>
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Social Links Modal */}
          {showSocialLinksModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl p-6 max-w-md w-full">
                <h3 className="text-xl font-bold mb-4">Edit Social Links</h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Linkedin size={16} className="text-blue-600" />
                      LinkedIn
                    </label>
                    <input
                      type="url"
                      placeholder="https://linkedin.com/in/yourprofile"
                      value={editForm.socialLinks?.linkedin || ""}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          socialLinks: {
                            ...editForm.socialLinks,
                            linkedin: e.target.value,
                          },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Github size={16} className="text-gray-800" />
                      GitHub
                    </label>
                    <input
                      type="url"
                      placeholder="https://github.com/yourusername"
                      value={editForm.socialLinks?.github || ""}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          socialLinks: {
                            ...editForm.socialLinks,
                            github: e.target.value,
                          },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Globe size={16} className="text-purple-600" />
                      Portfolio Website
                    </label>
                    <input
                      type="url"
                      placeholder="https://yourportfolio.com"
                      value={editForm.socialLinks?.portfolio || ""}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          socialLinks: {
                            ...editForm.socialLinks,
                            portfolio: e.target.value,
                          },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setShowSocialLinksModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSocialLinksSave}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Save Links
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Password Change Modal */}
          {showPasswordModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
              <div className="bg-white p-6 rounded-lg w-96 shadow-lg">
                <h2 className="text-lg font-semibold mb-4">Change Password</h2>

                <input
                  type="password"
                  placeholder="Current Password"
                  className="w-full border p-2 rounded mb-3"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />

                <input
                  type="password"
                  placeholder="New Password"
                  className="w-full border p-2 rounded mb-3"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />

                <div className="flex justify-end gap-3">
                  <button
                    className="px-4 py-2 bg-gray-200 rounded"
                    onClick={() => setShowPasswordModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="px-4 py-2 bg-blue-600 text-white rounded"
                    onClick={handleChangePassword}
                  >
                    Update
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Account Modal */}
          {showDeleteModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl p-6 max-w-md w-full">
                <h3 className="text-xl font-bold mb-4">Delete Account</h3>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete your account? This action
                  cannot be undone and all your data will be permanently
                  deleted.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
export default MyProfile;
