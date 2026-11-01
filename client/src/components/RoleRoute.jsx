import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { refreshStoredUser } from "@/lib/auth";

// Guards a route to the given roles, verifying the role with the server.
export default function RoleRoute({ roles, children }) {
  const token = localStorage.getItem("token");
  const [state, setState] = useState(token ? "checking" : "denied");
  // Stable dependency: callers pass an inline array
  const roleKey = roles.join(",");

  useEffect(() => {
    if (!token) return;
    refreshStoredUser()
      .then((user) => setState(roleKey.split(",").includes(user?.role) ? "allowed" : "forbidden"))
      .catch(() => setState("denied"));
  }, [token, roleKey]);

  if (state === "denied") return <Navigate to="/login" replace />;
  if (state === "forbidden") return <Navigate to="/" replace />;
  if (state === "checking") {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }
  return children;
}
