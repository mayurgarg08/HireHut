// src/api/axios.js
import axios from "axios";
import { API_URL } from "@/lib/config";

const axiosInstance = axios.create({
  baseURL: API_URL,
});

// Automatically attach token to every request
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;
