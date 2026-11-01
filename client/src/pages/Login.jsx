import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import AccountTypePicker from "../components/AccountTypePicker";
import { homeFor } from "@/lib/auth";
import { API_URL } from "@/lib/config";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [role, setRole] = useState("user");
  const [adminCode, setAdminCode] = useState("");
  const [searchParams] = useSearchParams();

  const navigate = useNavigate();

  useEffect(() => {
    const oauthError = searchParams.get("error");
    if (oauthError) {
      if (oauthError === "admin_password_required") {
        setError("Admin accounts must log in with email, password and the admin access code.");
      } else if (oauthError === "google_auth_failed") {
        setError("Google authentication failed. Please try again.");
      } else if (oauthError === "no_user_data") {
        setError("Failed to retrieve user data. Please try again.");
      } else {
        setError("Authentication failed. Please try again.");
      }
      window.history.replaceState({}, document.title, "/login");
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await axios.post(`${API_URL}/users/login`, {
        email,
        password,
        role,
        adminCode: role === "admin" ? adminCode : undefined,
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate(homeFor(data.user));
    } catch (err) {
      setError(err.response?.data?.message || "Login failed!");
    }
  };

  const handleGoogleLogin = () => {
    setError("");
    window.location.href = `${API_URL}/auth/google`;
  };

  const handleLinkedInLogin = () => {
    setError("");
    window.location.href = `${API_URL}/auth/linkedin?force=true`;
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <div
        className="flex w-[950px] h-[700px] bg-white p-4 shadow-2xl rounded-2xl overflow-hidden"
        style={{
          borderBottomLeftRadius: "80px",
        }}
      >
        <div
          className="hidden md:flex flex-col justify-center items-center w-3/5 
            bg-yellow-400 text-white px-12 py-8 relative"
          style={{
            borderTopLeftRadius: "15px",
            borderTopRightRadius: "80px",
            borderBottomRightRadius: "0px",
            borderBottomLeftRadius: "60px",
          }}
        >
          <img
            src="/logo.png"
            alt="HireHut Logo"
            className="w-40  mb-6 drop-shadow-lg"
          />

          <h1 className="text-4xl font-bold text-center leading-tight text-black">
            Welcome to HireHut
          </h1>

          <p className="mt-4 text-lg text-black/80 text-center max-w-md leading-relaxed">
            Find your dream job — anytime, anywhere!
          </p>

          <img
            src="/job-banner.webp"
            alt="Jobs Illustration"
            className="mt-4 w-81 rounded-2xl"
          />
        </div>

        <div className="flex justify-center items-center w-1/2">
          <div className="w-[80%]">
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-6">
              Log in
            </h2>

            <h2 className="text-3xl font-bold text-center text-blue-800 mb-6">
              Welcome Back 👋
            </h2>

            <AccountTypePicker value={role} onChange={setRole} />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <AnimatePresence initial={false}>
                {role === "admin" && (
                  <motion.input
                    key="code"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    type="password"
                    placeholder="Admin access code"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    required
                    className="p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </AnimatePresence>

              <div className="flex items-center px-1">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-blue-600 border-gray-300 rounded"
                />
                <label className="ml-2 text-sm text-gray-700">
                  Keep me logged in
                </label>
              </div>

              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
              >
                Login
              </button>
              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-400 text-red-700 px-4 py-2 rounded-lg animate-fadeIn">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-red-600"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10c0 4.418-3.582 8-8 8s-8-3.582-8-8 3.582-8 
        8-8 8 3.582 8 8zm-7-4a1 1 0 10-2 
        0v4a1 1 0 102 0V6zm-1 8a1.25 1.25 
        0 110-2.5A1.25 1.25 0 0110 14z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}
            </form>

            {/* Social login only works for job seeker accounts, so other account types get a note instead */}
            <AnimatePresence initial={false} mode="wait">
              {role !== "user" ? (
                <motion.p
                  key="social-note"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 overflow-hidden text-center text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2"
                >
                  Google/LinkedIn login is only available for job seeker accounts. Use your email and password to log in as {role === "admin" ? "an admin" : "a recruiter"}.
                </motion.p>
              ) : (
                <motion.div
                  key="social"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
              <div className="flex items-center my-4">
                <hr className="flex-grow border-gray-300" />
                <span className="px-3 text-gray-500 text-sm">
                  or continue with
                </span>
                <hr className="flex-grow border-gray-300" />
              </div>

              {/* Social Login */}
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleGoogleLogin}
                  className="flex items-center justify-center gap-2 border border-gray-300 py-2 rounded-lg hover:bg-gray-50 transition"
                >
                  <img
                    src="https://img.icons8.com/color/24/google-logo.png"
                    alt="Google"
                  />
                  Google
                </button>
                <button
                  onClick={handleLinkedInLogin}
                  className="flex items-center justify-center gap-2 border border-gray-300 py-2 rounded-lg hover:bg-gray-50 transition"
                >
                  <img
                    src="https://img.icons8.com/color/24/linkedin.png"
                    alt="LinkedIn"
                  />
                  LinkedIn
                </button>
              </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="mt-4 text-center text-gray-600">
              New here?{" "}
              <a href="/signup" className="text-blue-600 font-semibold">
                Create an account
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
