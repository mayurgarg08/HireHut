import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import io from "socket.io-client";
import {
  Send,
  Paperclip,
  MoreVertical,
  ArrowLeft,
  Search,
  Info,
  X,
  Trash2,
  BellOff,
  Bell,
  Ban,
  MessageSquare,
} from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";
import { Toaster, toast } from "react-hot-toast";

const SOCKET_URL = import.meta.env.VITE_API_URL || "https://hirehut.onrender.com";

const ChatPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [connections, setConnections] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [mutedConversations, setMutedConversations] = useState([]);

  // Initialize socket only once
  useEffect(() => {
    socketRef.current = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socketRef.current.on("connect", () => {
      console.log("Socket connected");
    });

    socketRef.current.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []); // Empty dependency - runs once

  // Fetch current user and setup socket
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const res = await axiosInstance.get("/users/me");
        const userId = res.data.data._id;
        setCurrentUserId(userId);

        if (res.data.data.mutedConversations) {
          const muted = res.data.data.mutedConversations.map((conv) => {
            if (typeof conv === "object" && conv._id) return String(conv._id);
            return String(conv);
          });
          setMutedConversations(muted);
        }

        if (socketRef.current?.connected) {
          socketRef.current.emit("addUser", String(userId));
        }
      } catch (error) {
        console.error("Error fetching current user:", error);
        // Fallback to localStorage
        try {
          const stored = JSON.parse(localStorage.getItem("user") || "null");
          if (stored?._id) {
            setCurrentUserId(String(stored._id));
            if (socketRef.current?.connected) {
              socketRef.current.emit("addUser", String(stored._id));
            }
          }
        } catch (e) {
          console.error("Error parsing stored user:", e);
        }
      }
    };

    fetchCurrentUser();
  }, []); // Empty dependency - runs once

  // Check if selected conversation is muted
  useEffect(() => {
    if (selectedUser?.userId) {
      const isMutedConv = mutedConversations.includes(String(selectedUser.userId));
      setIsMuted(isMutedConv);
    } else {
      setIsMuted(false);
    }
  }, [selectedUser?.userId, mutedConversations]);

  // Setup socket listeners
  useEffect(() => {
    if (!socketRef.current) return;

    const handleOnlineUsers = (users) => {
      setOnlineUsers(users || []);
    };

    const handleReceiveMessage = ({ message: newMessage }) => {
      if (!newMessage) return;

      const senderId = getSenderId(newMessage);
      if (!senderId || String(senderId) === String(currentUserId)) return;

      const normalized = {
        ...newMessage,
        sender: { _id: String(senderId) },
      };

      setMessages((prev) => [...prev, normalized]);

      // Update connections list
      setConnections((prev) =>
        prev.map((conn) => {
          if (String(conn.userId) === String(senderId)) {
            return {
              ...conn,
              lastMessage: newMessage.content,
              lastMessageTime: newMessage.createdAt,
              unreadCount: conn.unreadCount + 1,
            };
          }
          return conn;
        })
      );
    };

    const handleUserTyping = ({ userId: typingUserId, isTyping: typing }) => {
      if (String(typingUserId) === String(userId)) {
        setIsTyping(typing);
      }
    };

    const handleMessageSent = ({ message: sentMessage }) => {
      if (!sentMessage) return;
      setMessages((prev) => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        if (lastIndex >= 0 && updated[lastIndex]?.content === sentMessage.content) {
          updated[lastIndex] = sentMessage;
        }
        return updated;
      });
    };

    socketRef.current.on("getOnlineUsers", handleOnlineUsers);
    socketRef.current.on("receiveMessage", handleReceiveMessage);
    socketRef.current.on("userTyping", handleUserTyping);
    socketRef.current.on("messageSent", handleMessageSent);

    return () => {
      socketRef.current?.off("getOnlineUsers", handleOnlineUsers);
      socketRef.current?.off("receiveMessage", handleReceiveMessage);
      socketRef.current?.off("userTyping", handleUserTyping);
      socketRef.current?.off("messageSent", handleMessageSent);
    };
  }, [userId, currentUserId]); // Only re-run if userId or currentUserId changes

  // Fetch connections only once
  useEffect(() => {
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
          profilePicture: item.connectionUserId?.profilePicture || "",
          lastMessage: "",
          lastMessageTime: null,
          unreadCount: 0,
        }));
        setConnections(formattedData);
      } catch (error) {
        console.error("Error fetching connections:", error);
        toast.error("Failed to load connections");
      }
    };

    fetchConnections();
  }, []); // Empty dependency - runs once

  // Load messages when userId changes
  useEffect(() => {
    if (!userId || connections.length === 0) return;

    const user = connections.find((c) => String(c.userId) === String(userId));
    if (user) {
      setSelectedUser(user);
      fetchMessages(userId);
    }
  }, [userId, connections.length]); // Only when userId or connections.length changes

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages.length]); // Only when message count changes

  const scrollToBottom = useCallback(() => {
    const container = messagesContainerRef.current;
    if (container) {
      setTimeout(() => {
        container.scrollTop = container.scrollHeight;
      }, 100);
      return;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const fetchMessages = async (targetUserId) => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/messages/chat/${targetUserId}`);
      const msgs = (res.data.data || []).map((m) => {
        const sId =
          m?.sender?._id ||
          m?.sender ||
          m?.from ||
          m?.senderId ||
          m?.senderId?._id ||
          "";
        return { ...m, sender: { _id: String(sId) } };
      });
      setMessages(msgs);

      // Mark messages as read
      await axiosInstance.post("/messages/mark-read", {
        senderId: targetUserId,
      });

      // Update unread count
      setConnections((prev) =>
        prev.map((conn) => {
          if (String(conn.userId) === String(targetUserId)) {
            return { ...conn, unreadCount: 0 };
          }
          return conn;
        })
      );
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast.error("Failed to load messages");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !selectedUser) return;

    const messageContent = message.trim();
    const senderId = currentUserId;

    const tempMessage = {
      _id: `temp-${Date.now()}`,
      sender: { _id: String(senderId || "") },
      receiver: { _id: String(selectedUser.userId) },
      content: messageContent,
      createdAt: new Date().toISOString(),
      read: false,
    };

    try {
      setMessages((prev) => [...prev, tempMessage]);
      setMessage("");

      await axiosInstance.post("/messages/send", {
        receiverId: selectedUser.userId,
        content: messageContent,
      });

      if (socketRef.current) {
        socketRef.current.emit("stopTyping", {
          senderId: currentUserId,
          receiverId: selectedUser.userId,
        });
      }

      // Update connections
      setConnections((prev) =>
        prev.map((conn) => {
          if (String(conn.userId) === String(selectedUser.userId)) {
            return {
              ...conn,
              lastMessage: messageContent,
              lastMessageTime: new Date().toISOString(),
            };
          }
          return conn;
        })
      );
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
      setMessages((prev) => prev.filter((m) => m._id !== tempMessage._id));
    }
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);

    if (!socketRef.current || !selectedUser) return;

    socketRef.current.emit("typing", {
      senderId: currentUserId,
      receiverId: selectedUser.userId,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit("stopTyping", {
        senderId: currentUserId,
        receiverId: selectedUser.userId,
      });
    }, 2000);
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    navigate(`/chat/${user.userId}`);
    setShowUserInfo(false);
    setShowOptionsMenu(false);
  };

  const formatMessageTime = (date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now - messageDate) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
    } else if (diffInHours < 48) {
      return "Yesterday";
    } else {
      return messageDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedUser) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete this conversation with ${selectedUser.name}?`
    );
    if (!confirmDelete) return;

    try {
      await axiosInstance.delete("/messages/conversation", {
        data: { otherUserId: selectedUser.userId },
      });

      setMessages([]);
      setShowOptionsMenu(false);

      setConnections((prev) =>
        prev.map((conn) => {
          if (String(conn.userId) === String(selectedUser.userId)) {
            return {
              ...conn,
              lastMessage: "",
              lastMessageTime: null,
            };
          }
          return conn;
        })
      );

      toast.success("Conversation deleted successfully");
    } catch (error) {
      console.error("Error deleting conversation:", error);
      toast.error("Failed to delete conversation");
    }
  };

  const handleMarkAsUnread = async () => {
    if (!selectedUser) return;

    try {
      await axiosInstance.post("/messages/mark-unread", {
        otherUserId: selectedUser.userId,
      });

      setConnections((prev) =>
        prev.map((conn) => {
          if (String(conn.userId) === String(selectedUser.userId)) {
            return { ...conn, unreadCount: Math.max(1, conn.unreadCount) };
          }
          return conn;
        })
      );

      setShowOptionsMenu(false);
      toast.success("Marked as unread");
    } catch (error) {
      console.error("Error marking as unread:", error);
      toast.error("Failed to mark as unread");
    }
  };

  const handleMuteConversation = async () => {
    if (!selectedUser) return;

    try {
      if (isMuted) {
        await axiosInstance.post("/messages/unmute", {
          otherUserId: selectedUser.userId,
        });
        setIsMuted(false);
        setMutedConversations((prev) =>
          prev.filter((id) => String(id) !== String(selectedUser.userId))
        );
        toast.success("Conversation unmuted");
      } else {
        await axiosInstance.post("/messages/mute", {
          otherUserId: selectedUser.userId,
        });
        setIsMuted(true);
        setMutedConversations((prev) => [...prev, String(selectedUser.userId)]);
        toast.success("Conversation muted");
      }
      setShowOptionsMenu(false);
    } catch (error) {
      console.error("Error toggling mute:", error);
      toast.error("Failed to update mute status");
    }
  };

  const handleBlockUser = async () => {
    if (!selectedUser) return;

    const confirmBlock = window.confirm(
      `Are you sure you want to block ${selectedUser.name}?`
    );
    if (!confirmBlock) return;

    try {
      await axiosInstance.post("/messages/block-user", {
        blockedUserId: selectedUser.userId,
      });

      setConnections((prev) =>
        prev.filter((conn) => String(conn.userId) !== String(selectedUser.userId))
      );

      setSelectedUser(null);
      setShowOptionsMenu(false);
      navigate("/messages");
      toast.success(`${selectedUser.name} blocked successfully`);
    } catch (error) {
      console.error("Error blocking user:", error);
      toast.error("Failed to block user");
    }
  };

  const getInitials = (name) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const getSenderId = (msg) => {
    if (!msg) return null;
    const s = msg.sender;
    if (!s) return null;
    if (typeof s === "string") return s;
    if (s._id) return String(s._id);
    if (s.id) return String(s.id);
    return null;
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const filteredConnections = connections.filter((conn) =>
    conn.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const avatarGradients = [
    "from-purple-400 to-pink-500",
    "from-green-400 to-teal-500",
    "from-blue-400 to-indigo-500",
    "from-orange-400 to-red-500",
    "from-rose-400 to-purple-500",
  ];

  return (
    <div className="flex min-h-screen bg-gray-100">
      <SideNav isOpen={isOpen} />

      <main
        className={`flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? "md:ml-60" : "md:ml-10"
        } mt-[65px] overflow-x-hidden w-full`}
      >
        <Toaster position="top-center" />
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="w-full h-[calc(100vh-65px)] flex justify-center items-center px-2">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden flex w-full h-full lg:w-[90%] lg:h-[93%] transition-all">
          {/* Sidebar - Connections List */}
          <div className="w-80 border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">
                Messaging
              </h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search messages"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredConnections.length > 0 ? (
                filteredConnections.map((conn, index) => (
                  <button
                    key={conn._id}
                    onClick={() => handleUserSelect(conn)}
                    className={`w-full p-4 flex items-start gap-3 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                      String(selectedUser?.userId) === String(conn.userId) ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-12 h-12 rounded-full bg-gradient-to-br ${
                          avatarGradients[index % avatarGradients.length]
                        } flex items-center justify-center text-white font-semibold`}
                      >
                        {getInitials(conn.name)}
                      </div>
                      {isUserOnline(conn.userId) && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                      )}
                    </div>
                    <div className="flex-1 text-left overflow-hidden">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm truncate">
                            {conn.name}
                          </h3>
                          {mutedConversations.includes(String(conn.userId)) && (
                            <BellOff className="w-3 h-3 text-gray-400 flex-shrink-0" />
                          )}
                        </div>
                        {conn.lastMessageTime && (
                          <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                            {formatMessageTime(conn.lastMessageTime)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        {conn.lastMessage ||
                          conn.headline ||
                          "Start a conversation"}
                      </p>
                      {conn.unreadCount > 0 && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full">
                          {conn.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    <Search className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-sm text-gray-500">No connections found</p>
                </div>
              )}
            </div>
          </div>

          {/* Chat Area */}
          {selectedUser ? (
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigate("/connections")}
                    className="lg:hidden p-2 hover:bg-gray-100 rounded-full"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div
                    className={`w-10 h-10 rounded-full bg-gradient-to-br ${
                      avatarGradients[
                        connections.findIndex(
                          (c) => String(c.userId) === String(selectedUser.userId)
                        ) % avatarGradients.length
                      ]
                    } flex items-center justify-center text-white font-semibold relative`}
                  >
                    {getInitials(selectedUser.name)}
                    {isUserOnline(selectedUser.userId) && (
                      <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {selectedUser.name}
                      </h3>
                      {isMuted && (
                        <BellOff className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      {isUserOnline(selectedUser.userId)
                        ? "Online"
                        : selectedUser.headline || selectedUser.position}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 relative">
                  <button
                    onClick={() => setShowUserInfo(!showUserInfo)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Info className="w-5 h-5 text-gray-600" />
                  </button>
                  <button
                    onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <MoreVertical className="w-5 h-5 text-gray-600" />
                  </button>

                  {/* Options Dropdown Menu */}
                  {showOptionsMenu && (
                    <div className="absolute right-0 top-12 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      <button
                        onClick={handleMarkAsUnread}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Mark as unread
                      </button>
                      <button
                        onClick={handleMuteConversation}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3"
                      >
                        {isMuted ? (
                          <>
                            <Bell className="w-4 h-4" />
                            Unmute conversation
                          </>
                        ) : (
                          <>
                            <BellOff className="w-4 h-4" />
                            Mute conversation
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleDeleteConversation}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete conversation
                      </button>
                      <div className="border-t border-gray-200 my-1"></div>
                      <button
                        onClick={handleBlockUser}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-red-600"
                      >
                        <Ban className="w-4 h-4" />
                        Block user
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages Area */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-4"
              >
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : messages.length > 0 ? (
                  <>
                    {messages.map((msg, index) => {
                      const isCurrentUser =
                        String(getSenderId(msg)) === String(currentUserId);
                      const showDate =
                        index === 0 ||
                        new Date(
                          messages[index - 1].createdAt
                        ).toDateString() !==
                          new Date(msg.createdAt).toDateString();

                      return (
                        <React.Fragment key={msg._id}>
                          {showDate && (
                            <div className="flex items-center justify-center my-4">
                              <span className="px-3 py-1 bg-gray-200 text-xs text-gray-600 rounded-full">
                                {new Date(msg.createdAt).toLocaleDateString(
                                  "en-US",
                                  {
                                    weekday: "long",
                                    month: "long",
                                    day: "numeric",
                                  }
                                )}
                              </span>
                            </div>
                          )}
                          <div
                            className={`flex ${
                              isCurrentUser ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-md px-4 py-2 rounded-2xl ${
                                isCurrentUser
                                  ? "bg-blue-600 text-white rounded-br-sm"
                                  : "bg-white text-gray-900 rounded-bl-sm shadow-sm"
                              }`}
                            >
                              <p className="text-sm break-words">
                                {msg.content}
                              </p>
                              <p
                                className={`text-xs mt-1 ${
                                  isCurrentUser
                                    ? "text-blue-100"
                                    : "text-gray-500"
                                }`}
                              >
                                {formatMessageTime(msg.createdAt)}
                              </p>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="bg-white px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                            <div
                              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                              style={{ animationDelay: "0.1s" }}
                            ></div>
                            <div
                              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                              style={{ animationDelay: "0.2s" }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-3">
                      <Send className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">
                      No messages yet
                    </h3>
                    <p className="text-sm text-gray-500">
                      Start the conversation with {selectedUser.name}
                    </p>
                  </div>
                )}
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-200 bg-white">
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
                  >
                    <Paperclip className="w-5 h-5 text-gray-600" />
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx"
                  />
                  <div className="flex-1 relative">
                    <textarea
                      value={message}
                      onChange={handleTyping}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                      placeholder="Write a message..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-full resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 max-h-32"
                      rows="1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={!message.trim()}
                    className={`p-3 rounded-full transition-colors flex-shrink-0 ${
                      message.trim()
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "bg-gray-200 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Send className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Select a conversation
                </h3>
                <p className="text-gray-500">
                  Choose a connection to start messaging
                </p>
              </div>
            </div>
          )}

          {/* User Info Sidebar */}
          {showUserInfo && selectedUser && (
            <div className="w-80 border-l border-gray-200 bg-white overflow-y-auto">
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">Profile</h3>
                  <button
                    onClick={() => setShowUserInfo(false)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-center mb-6">
                  <div
                    className={`w-20 h-20 mx-auto rounded-full bg-gradient-to-br ${
                      avatarGradients[
                        connections.findIndex(
                          (c) => String(c.userId) === String(selectedUser.userId)
                        ) % avatarGradients.length
                      ]
                    } flex items-center justify-center text-white font-semibold text-2xl mb-3`}
                  >
                    {getInitials(selectedUser.name)}
                  </div>
                  <h4 className="font-semibold text-gray-900 text-lg">
                    {selectedUser.name}
                  </h4>
                  <p className="text-sm text-gray-500 mb-3">
                    {selectedUser.headline}
                  </p>
                  <button
                    onClick={() => navigate(`/profile/${selectedUser.userId}`)}
                    className="text-blue-600 text-sm font-semibold hover:underline"
                  >
                    View Profile
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">
                      About
                    </h4>
                    <p className="text-sm text-gray-600">
                      {selectedUser.company && (
                        <span className="block">
                          {selectedUser.position} at {selectedUser.company}
                        </span>
                      )}
                      {selectedUser.location && (
                        <span className="block text-gray-500">
                          {selectedUser.location}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <button
                      onClick={handleBlockUser}
                      className="w-full text-left text-sm text-red-600 hover:bg-red-50 px-3 py-2 rounded"
                    >
                      Block user
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
};

export default ChatPage;