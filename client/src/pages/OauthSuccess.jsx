import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStoredUser, homeFor } from "@/lib/auth";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const userParam = params.get("user");
    const errorParam = params.get("error");

    if (errorParam) {
      let errorMessage = "Authentication failed. Please try again.";
      
      if (errorParam === "google_auth_failed") {
        errorMessage = "Google authentication failed. Please try again.";
      } else if (errorParam === "linkedin_auth_failed") {
        errorMessage = "LinkedIn authentication failed. Please try again.";
      } else if (errorParam === "no_user_data") {
        errorMessage = "Failed to retrieve user data. Please try again.";
      }
      
      setError(errorMessage);
      setTimeout(() => navigate("/login"), 2000);
      return;
    }

    if (!token) {
      console.error("No token received");
      navigate("/login");
      return;
    }

    try {
      // Store token
      localStorage.setItem("token", token);

      // Store user data if available
      if (userParam) {
        const user = JSON.parse(decodeURIComponent(userParam));
        localStorage.setItem("user", JSON.stringify(user));
      }

      // Clear the URL parameters and redirect
      window.history.replaceState({}, document.title, "/auth-success");
      
      // Small delay to ensure storage is complete
      setTimeout(() => {
        navigate(homeFor(getStoredUser()), { replace: true });
      }, 100);
    } catch (error) {
      console.error("Error processing OAuth callback:", error);
      setError("Failed to complete authentication");
      setTimeout(() => navigate("/login"), 2000);
    }
  }, [navigate]);

  if (error) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="mb-4">
            <svg
              className="mx-auto h-12 w-12 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <p className="text-red-600 text-lg mb-4 font-semibold">{error}</p>
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-700 text-lg font-semibold">Logging you in...</p>
        <p className="text-gray-500 text-sm mt-2">Please wait...</p>
      </div>
    </div>
  );
};

export default OAuthSuccess;