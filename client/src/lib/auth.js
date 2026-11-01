import axiosInstance from "@/api/axios";

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

export const isStaff = (user) => ["recruiter", "admin"].includes(user?.role);

// Where to land after signing in
export const homeFor = (user) => (isStaff(user) ? "/studio" : "/");

// Refresh the cached user (role may have been changed by an admin).
// The server enforces roles anyway; this only drives the UI.
export const refreshStoredUser = async () => {
  const { data } = await axiosInstance.get("/users/me");
  const u = data?.data;
  if (!u) return null;
  const user = {
    _id: u._id,
    name: u.name,
    email: u.email,
    role: u.role || "user",
    organization: u.organization || "",
    profilePicture: u.profilePicture,
  };
  localStorage.setItem("user", JSON.stringify(user));
  return user;
};

// Fire-and-forget click tracking for items posted on HireHut
export const trackPostClick = (item) => {
  if (item?.isPosted && item.postId) {
    axiosInstance.post(`/posts/${item.postId}/click`).catch(() => {});
  }
};
