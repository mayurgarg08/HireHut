import {
  Home,
  FileText,
  Users,
  Bell,
  Mail,
  User,
  LogOutIcon,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Sidebar({ isOpen }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await fetch("https://hirehut.onrender.com/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      localStorage.removeItem("token");
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const menuItems = [
    { name: "Dashboard", icon: Home, path: "/" },
    { name: "Your Resume", icon: FileText, path: "/resume" },
    { name: "Connections", icon: Users, path: "/connections" },
    { name: "Messaging", icon: Mail, path: "/messages" },
    { name: "Your Profile", icon: User, path: "/profile" },
    { name: "Notifications", icon: Bell, path: "/notifications" },
  ];

  return (
    <div
      className={`
        fixed top-[65px] left-0 z-50 h-[92vh] bg-white border-r py-3 flex flex-col
        transition-all duration-500 ease-in-out
        ${isOpen ? "w-60" : "w-16"}
      `}
      style={{
        boxShadow: isOpen
          ? "0 4px 16px 0 rgba(31, 38, 135, 0.12)" 
          : "0 1px 4px 0 rgba(31, 38, 135, 0.06)", 
      }}
    >
      {/* Menu */}
      <nav className="flex-1 mt-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 text-base font-medium transition-colors ${
                isActive
                  ? "bg-blue-100 text-blue-600 border-r-4 border-blue-600"
                  : "text-gray-700 hover:bg-gray-100 hover:text-blue-600"
              }`}
            >
              <Icon className="ml-2 h-6 w-6 flex-shrink-0" />
              <span
                className={`transition-all duration-300 origin-left ${
                  isOpen
                    ? "opacity-100 ml-2 scale-100"
                    : "opacity-0 ml-0 scale-95 pointer-events-none select-none"
                }`}
                style={{
                  width: isOpen ? "auto" : 0,
                  display: isOpen ? "inline" : "inline-block",
                }}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-md"
        >
          <LogOutIcon size={20} />
          <span
            className={`transition-all duration-300 origin-left ${
              isOpen
                ? "opacity-100 ml-2 scale-100"
                : "opacity-0 ml-0 scale-95 pointer-events-none select-none"
            }`}
            style={{
              width: isOpen ? "auto" : 0,
              display: isOpen ? "inline" : "inline-block",
            }}
          >
            Logout
          </span>
        </button>
      </div>
    </div>
  );
}
