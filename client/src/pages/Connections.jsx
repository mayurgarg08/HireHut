import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import {
  Search,
  MoreHorizontal,
  UserPlus,
  Filter,
  UserCircle,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axios from "axios";
import axiosInstance from "../api/axios";

const ConnectionsPage = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [connections, setConnections] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [filteredConnections, setFilteredConnections] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("recent");
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [pendingSentIds, setPendingSentIds] = useState(new Set());
  const [selectedFilters, setSelectedFilters] = useState({
    company: "",
    position: "",
    location: "",
  });
  const [activeTab, setActiveTab] = useState("people");

  const navigate = useNavigate();

  const fetchConnections = async () => {
    try {
      const res = await axiosInstance.get("/connections/me");
      const formattedData = res.data.data.map((item) => ({
        _id: item._id,
        userId: item.connectionUserId?._id,
        name:
          item.connectionUserId?.fullName ||
          item.connectionUserId?.name ||
          item.connectionUserId?.username ||
          "User",
        headline: item.connectionUserId?.headline || "",
        company: item.connectionUserId?.company || "",
        position: item.connectionUserId?.position || "",
        location: item.connectionUserId?.location || "",
        connectedOn: item.connectedOn ? new Date(item.connectedOn) : new Date(),
        mutualConnections: item.mutualConnections || 0,
      }));

      setConnections(formattedData);
      setFilteredConnections(formattedData);
    } catch (error) {
      console.log(" Error fetching connections:", error);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const rec = await axiosInstance.get("/connections/received");
        const sent = await axiosInstance.get("/connections/sent");

        setReceivedRequests(rec.data.data);
        setSentRequests(sent.data.data);

        const ids = new Set(
          (sent.data.data || []).map(
            (r) => r.connectionUserId?._id || r.connectionUserId
          )
        );

        setPendingSentIds(ids);
      } catch (err) {
        console.log("Request fetch error:", err);
      }
    };

    fetchRequests();
  }, []);

  useEffect(() => {
    let result = [...connections];

    if (searchQuery) {
      result = result.filter(
        (conn) =>
          conn.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conn.headline.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conn.company.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedFilters.company) {
      result = result.filter((conn) =>
        conn.company
          .toLowerCase()
          .includes(selectedFilters.company.toLowerCase())
      );
    }
    if (selectedFilters.position) {
      result = result.filter((conn) =>
        conn.position
          .toLowerCase()
          .includes(selectedFilters.position.toLowerCase())
      );
    }
    if (selectedFilters.location) {
      result = result.filter((conn) =>
        conn.location
          .toLowerCase()
          .includes(selectedFilters.location.toLowerCase())
      );
    }

    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "mutual") {
      result.sort((a, b) => b.mutualConnections - a.mutualConnections);
    } else {
      result.sort((a, b) => b.connectedOn - a.connectedOn);
    }

    setFilteredConnections(result);
  }, [searchQuery, selectedFilters, sortBy, connections]);

  const formatDate = (date) => {
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "today";
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    });
  };

  const fetchSuggestions = async () => {
    try {
      const res = await axiosInstance.get("/users/suggestions");
      const raw = res.data.suggestions || res.data.data || [];

      const connectedIds = new Set(connections.map((c) => String(c.userId)));
      const receivedIds = new Set(
        (receivedRequests || []).map((r) =>
          String(r.userId?._id || r.userId || "")
        )
      );
      const excluded = new Set([...connectedIds, ...receivedIds]);

      const filtered = raw.filter((u) => !excluded.has(String(u._id)));

      setSuggestions(filtered);
      setSuggestedUsers(filtered);
    } catch (err) {
      console.error("Suggestions fetch error:", err);
    }
  };

  useEffect(() => {
    fetchSuggestions();
  }, [connections, receivedRequests]);

  const handleConnect = async (receiverId) => {
    if (
      pendingSentIds.has(receiverId) ||
      pendingSentIds.has(String(receiverId))
    ) {
      toast.error("Request already sent");
      return;
    }
    try {
      await axiosInstance.post("/connections/send", {
        connectionUserId: receiverId,
      });

      toast.success("Connection request sent");

      setSentRequests((prev) => [...prev, { receiverId }]);
      setPendingSentIds((prev) => {
        const next = new Set(prev);
        next.add(receiverId);
        return next;
      });

      await fetchSuggestions();
      await fetchConnections();
    } catch (err) {
      console.error("connect error:", err);
      toast.error("Something went wrong");
    }
  };

  const handleRemoveConnection = async (connection) => {
    try {
      await axiosInstance.delete("/connections/remove", {
        data: { connectionUserId: connection.userId },
      });

      toast.success("Removed");

      setConnections((prev) =>
        prev.filter((c) => String(c.userId) !== String(connection.userId))
      );
      setFilteredConnections((prev) =>
        prev.filter((c) => String(c.userId) !== String(connection.userId))
      );
    } catch (err) {
      console.error("remove connection error:", err);
      toast.error("Error removing connection");
    }
  };

  const avatarGradients = [
    "from-purple-400 to-pink-500",
    "from-green-400 to-teal-500",
    "from-blue-400 to-indigo-500",
    "from-orange-400 to-red-500",
    "from-rose-400 to-purple-500",
  ];

  const acceptReq = async (requestId) => {
    try {
      const res = await axiosInstance.post(`/connections/accept/${requestId}`);
      toast.success("Request accepted");

      const reqObj = receivedRequests.find((r) => r._id === requestId);
      const acceptedUserId =
        reqObj?.userId?._id ||
        reqObj?.userId ||
        res?.data?.data?.connectionUserId;

      setReceivedRequests((prev) => prev.filter((r) => r._id !== requestId));

      await fetchConnections();

      if (acceptedUserId) {
        setSuggestions((prev) => prev.filter((s) => s._id !== acceptedUserId));
        setSuggestedUsers((prev) =>
          prev.filter((s) => s._id !== acceptedUserId)
        );

        setPendingSentIds((prev) => {
          const next = new Set(prev);
          next.delete(acceptedUserId);
          return next;
        });
      }
    } catch (err) {
      console.error("accept error:", err);
      toast.error("Error accepting request");
    }
  };

  const rejectReq = async (requestId) => {
    try {
      await axiosInstance.post(`/connections/reject/${requestId}`);
      toast.success("Request rejected");

      setReceivedRequests((prev) => prev.filter((r) => r._id !== requestId));
    } catch (err) {
      console.error("reject error:", err);
      toast.error("Error rejecting request");
    }
  };

  const clearFilters = () => {
    setSelectedFilters({ company: "", position: "", location: "" });
  };

  return (
    <div className="flex min-h-screen bg-gray-100 overflow-x-hidden">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-4"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <Toaster position="top-center" />
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="max-w-7xl mx-auto py-6">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-2xl flex justify-center font-semibold text-gray-900 mb-1">
              {connections.length} Connections
            </h1>
            <p className="text-sm flex justify-center text-gray-600">
              Grow your network and stay in touch
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Sidebar */}
            <div className="lg:col-span-1 space-y-4">
              {/* Invitations */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 text-sm">
                    Invitations
                  </h3>
                  <span className="text-xs text-gray-500">Manage</span>
                </div>
                <div className="space-y-4 mt-3">
                  {receivedRequests.length > 0 ? (
                    receivedRequests.map((req) => {
                      const user = req.userId || {};
                      const displayName = user.fullName || user.name || "User";
                      const displayHeadline = user.headline || "No headline";

                      return (
                        <div key={req._id} className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                            {displayName.slice(0, 2).toUpperCase()}
                          </div>

                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900">
                              {displayName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {displayHeadline}
                            </p>
                          </div>

                          <button
                            onClick={() => acceptReq(req._id)}
                            className="text-blue-600 px-2 py-1 border rounded"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => rejectReq(req._id)}
                            className="text-red-600 px-2 py-1 border rounded"
                          >
                            Reject
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-gray-500">No pending requests</p>
                  )}
                </div>
              </div>

              {/* Manage Network Sidebar */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sticky top-24">
                <h3 className="font-semibold text-gray-900 mb-4 text-base">
                  Manage my network
                </h3>
                <div className="space-y-1">
                  {/* Connections */}
                  <button
                    onClick={() => setActiveTab("connections")}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm transition-colors flex items-center justify-between font-semibold ${
                      activeTab === "connections"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <span>Connections</span>
                    <span className="text-gray-500">{connections.length}</span>
                  </button>

                  {/* People You May Know */}
                  <button
                    onClick={() => setActiveTab("people")}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm transition-colors flex items-center justify-between ${
                      activeTab === "people"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <span>Discover New Connections</span>
                  </button>

                  {/* Received Invitations */}
                  <button
                    onClick={() => setActiveTab("received")}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm transition-colors flex items-center justify-between ${
                      activeTab === "received"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <span>Received Invitations</span>
                    <span className="text-gray-500">
                      {receivedRequests.length}
                    </span>
                  </button>

                  {/* Sent Invitations */}
                  <button
                    onClick={() => setActiveTab("sent")}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm transition-colors flex items-center justify-between ${
                      activeTab === "sent"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <span>Sent Invitations</span>
                    <span className="text-gray-500">{sentRequests.length}</span>
                  </button>
                </div>

                {/* Connection Stats Section */}
                <div className="mt-6 bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">
                    Connection Stats
                  </h4>
                  <div className="text-sm space-y-1 text-gray-700">
                    <p className="flex justify-between">
                      <span>Total Connections</span>
                      <span>{connections.length}</span>
                    </p>
                    <p className="flex justify-between">
                      <span>New this week</span>
                      <span>0</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Pending requests</span>
                      <span>{receivedRequests.length}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {activeTab === "connections" ? (
                <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    Your Connections
                  </h2>
                  <div className="space-y-4">
                    {filteredConnections.length > 0 ? (
                      filteredConnections.map((conn) => (
                        <div
                          key={conn._id}
                          className="flex items-center justify-between p-4 border border-gray-300 rounded-lg"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-semibold">
                              {((conn.name || "User") + "")
                                .split(" ")
                                .map((n) => (n ? n[0] : ""))
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {conn.name}
                              </h4>
                              <p className="text-sm text-gray-500">
                                {conn.headline ||
                                  `${conn.position || ""} ${
                                    conn.company ? "• " + conn.company : ""
                                  }`}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                Connected · {formatDate(conn.connectedOn)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              className="px-3 py-1 border rounded text-sm text-gray-700"
                              onClick={() => navigate(`/chat/${conn.userId}`)}
                            >
                              Message
                            </button>

                            <button
                              onClick={() => handleRemoveConnection(conn)}
                              className="px-3 py-1 border border-red-200 rounded text-sm text-red-600"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-8">
                        No connections yet
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      People you may know
                    </h2>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {suggestedUsers.slice(0, 12).map((user, index) => {
                      const gradient =
                        avatarGradients[index % avatarGradients.length];

                      return (
                        <div
                          key={user._id}
                          className="border border-gray-200 rounded-lg hover:shadow-md transition-shadow bg-white overflow-hidden"
                        >
                          <div className="relative">
                            <div className="h-16 bg-gradient-to-r from-gray-200 to-gray-300"></div>
                            <div
                              className={`absolute -bottom-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-semibold text-lg border-4 border-white`}
                            >
                              {user.fullName
                                ? user.fullName.slice(0, 2).toUpperCase()
                                : "U"}
                            </div>
                          </div>

                          <div className="pt-10 px-3 pb-3 text-center">
                            <h4 className="text-sm font-semibold text-gray-900 hover:text-blue-600 hover:underline cursor-pointer mb-1">
                              {user.fullName}
                            </h4>
                            <p className="text-xs text-gray-500 line-clamp-2 mb-2 min-h-[2rem]">
                              {user.headline ||
                                (user.position && user.company
                                  ? `${user.position} at ${user.company}`
                                  : "No details available")}
                            </p>
                            <div className="flex items-center justify-center gap-1 text-xs text-gray-500 mb-3">
                              {user.mutualConnections > 0 && (
                                <>
                                  <div className="w-4 h-4 rounded-full bg-gray-300"></div>
                                  <span>{user.mutualConnections} mutual</span>
                                </>
                              )}
                            </div>
                            <button
                              onClick={() => handleConnect(user._id)}
                              disabled={
                                pendingSentIds.has(user._id) ||
                                pendingSentIds.has(String(user._id))
                              }
                              className={`w-full py-1.5 rounded-full text-sm font-semibold transition-colors ${
                                pendingSentIds.has(user._id) ||
                                pendingSentIds.has(String(user._id))
                                  ? "bg-gray-100 text-gray-600 border border-gray-200 cursor-default"
                                  : "border-2 border-blue-600 text-blue-600 hover:bg-blue-50"
                              }`}
                            >
                              {pendingSentIds.has(user._id) ||
                              pendingSentIds.has(String(user._id))
                                ? "Pending"
                                : "Connect"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ConnectionsPage;
