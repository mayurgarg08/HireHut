import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Briefcase,
  GraduationCap,
  Trophy,
  FileText,
  Clock,
  Bell,
  Filter,
  Check,
  ExternalLink,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import { API_URL } from "@/lib/config";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [filteredNotifications, setFilteredNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [readNotifications, setReadNotifications] = useState(new Set());
  const [isOpen, setIsOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
    // Load read notifications from localStorage
    const read = JSON.parse(localStorage.getItem("readNotifications") || "[]");
    setReadNotifications(new Set(read));
  }, []);

  useEffect(() => {
    filterNotifications();
  }, [notifications, activeFilter]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        `${API_URL}/notifications`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );
      setNotifications(data.data || []);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterNotifications = () => {
    if (activeFilter === "all") {
      setFilteredNotifications(notifications);
    } else {
      setFilteredNotifications(
        notifications.filter((n) => n.category === activeFilter),
      );
    }
  };

  const markAsRead = (notificationId) => {
    const updatedRead = new Set(readNotifications);
    updatedRead.add(notificationId);
    setReadNotifications(updatedRead);
    localStorage.setItem("readNotifications", JSON.stringify([...updatedRead]));
  };

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);

    // Handle external links
    if (notification.link?.startsWith("http")) {
      window.open(notification.link, "_blank");
    } else if (notification.link) {
      navigate(notification.link);
    }
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotifications(new Set(allIds));
    localStorage.setItem("readNotifications", JSON.stringify(allIds));
  };

  const getIcon = (iconType) => {
    const iconProps = { size: 20, strokeWidth: 2 };
    switch (iconType) {
      case "briefcase":
        return <Briefcase {...iconProps} />;
      case "graduation-cap":
        return <GraduationCap {...iconProps} />;
      case "trophy":
        return <Trophy {...iconProps} />;
      case "file-text":
        return <FileText {...iconProps} />;
      case "clock":
        return <Clock {...iconProps} />;
      default:
        return <Bell {...iconProps} />;
    }
  };

  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = now - time;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  const filters = [
    { id: "all", label: "All", count: notifications.length },
    {
      id: "opportunity",
      label: "Opportunities",
      count: notifications.filter((n) => n.category === "opportunity").length,
    },
    {
      id: "learning",
      label: "Learning",
      count: notifications.filter((n) => n.category === "learning").length,
    },
    {
      id: "competition",
      label: "Competitions",
      count: notifications.filter((n) => n.category === "competition").length,
    },
    {
      id: "urgent",
      label: "Urgent",
      count: notifications.filter((n) => n.category === "urgent").length,
    },
  ];

  const unreadCount = notifications.filter(
    (n) => !readNotifications.has(n.id),
  ).length;

  if (loading) {
    return (
      <>
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />
        <SideNav isOpen={isOpen} />
        <div
          className={`pt-20 transition-all duration-300 ${
            isOpen ? "ml-60" : "ml-16"
          }`}
        >
          <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-600 font-medium">
                Loading notifications...
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />
      <SideNav isOpen={isOpen} />
      <div
        className={`pt-20 transition-all duration-300 ${
          isOpen ? "ml-60" : "ml-12"
        }`}
      >
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8 px-4">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
                  >
                    <Check size={16} />
                    Mark all as read
                  </button>
                )}
              </div>
              <p className="text-slate-600">
                {unreadCount > 0
                  ? `You have ${unreadCount} unread notification${
                      unreadCount !== 1 ? "s" : ""
                    }`
                  : "You're all caught up!"}
              </p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Filter size={18} className="text-slate-600" />
                <span className="text-sm font-semibold text-slate-700">
                  Filter by
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                      activeFilter === filter.id
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {filter.label}
                    {filter.count > 0 && (
                      <span
                        className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                          activeFilter === filter.id
                            ? "bg-white/20"
                            : "bg-slate-200"
                        }`}
                      >
                        {filter.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Notifications List */}
            <div className="space-y-3">
              {filteredNotifications.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-12 text-center">
                  <Bell size={48} className="mx-auto text-slate-300 mb-4" />
                  <h3 className="text-xl font-semibold text-slate-700 mb-2">
                    No notifications
                  </h3>
                  <p className="text-slate-500">
                    {activeFilter === "all"
                      ? "You're all caught up! Check back later for updates."
                      : `No ${activeFilter} notifications at the moment.`}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notification) => {
                  const isRead = readNotifications.has(notification.id);
                  const isUrgent = notification.category === "urgent";

                  return (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`group bg-white rounded-xl shadow-md border-2 transition-all duration-300 cursor-pointer hover:shadow-xl hover:scale-[1.01] ${
                        isRead
                          ? "border-slate-200 opacity-75"
                          : isUrgent
                            ? "border-red-300 bg-gradient-to-r from-red-50 to-white"
                            : "border-blue-200 bg-gradient-to-r from-blue-50 to-white"
                      }`}
                    >
                      <div className="p-5">
                        <div className="flex gap-4">
                          {/* Icon */}
                          <div
                            className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                              isUrgent
                                ? "bg-gradient-to-br from-red-500 to-red-600 text-white"
                                : "bg-gradient-to-br from-blue-500 to-indigo-600 text-white group-hover:scale-110"
                            }`}
                          >
                            {getIcon(notification.icon)}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h3 className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors duration-200">
                                {notification.title}
                              </h3>
                              {!isRead && (
                                <div className="w-2.5 h-2.5 rounded-full bg-blue-600 flex-shrink-0 mt-1.5"></div>
                              )}
                            </div>

                            <p className="text-slate-700 text-sm mb-3 line-clamp-2">
                              {notification.message}
                            </p>

                            {/* Metadata */}
                            {notification.metadata && (
                              <div className="flex flex-wrap gap-2 mb-3">
                                {notification.metadata.company && (
                                  <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-full">
                                    {notification.metadata.company}
                                  </span>
                                )}
                                {notification.metadata.location && (
                                  <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-full">
                                    📍 {notification.metadata.location}
                                  </span>
                                )}
                                {notification.metadata.stipend && (
                                  <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                                    ₹{notification.metadata.stipend}/mo
                                  </span>
                                )}
                                {notification.metadata.platform && (
                                  <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                                    {notification.metadata.platform}
                                  </span>
                                )}
                                {notification.metadata.daysLeft !==
                                  undefined && (
                                  <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">
                                    ⏰ {notification.metadata.daysLeft} days
                                    left
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Footer */}
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span>{getTimeAgo(notification.timestamp)}</span>
                              <ExternalLink
                                size={14}
                                className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-blue-600"
                              />
                            </div>
                          </div>

                          {/* Logo */}
                          {notification.metadata?.logo && (
                            <div className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                              <img
                                src={notification.metadata.logo}
                                alt=""
                                className="w-full h-full object-contain p-1"
                                onError={(e) => {
                                  e.target.style.display = "none";
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom spacing */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Notifications;
