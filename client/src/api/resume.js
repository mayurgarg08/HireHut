import axios from "./axios";

export const fetchMyResumes = async () => {
  try {
    const { data } = await axios.get("/resume/me");
    return data;
  } catch (err) {
    console.error("Fetch resumes error:", err);
    return { success: false };
  }
};

export const createOrUpdateResume = async (data) => {
  try {
    const res = await axios.post("/resume", data);
    return res.data;
  } catch (err) {
    console.error("Error saving resume:", err.response?.data || err.message);
    // return server error info so UI can show it
    return {
      success: false,
      status: err.response?.status,
      error: err.response?.data || err.message,
    };
  }
};
