import Message from "../models/Message.js";
import User from "../models/User.js";
import Connection from "../models/Connection.js";

export const sendMessage = async (req, res) => {
  try {
    const sender = req.user._id;
    const { receiverId, content } = req.body;

    if (!receiverId || !content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Receiver ID and content are required",
      });
    }

    const message = await Message.create({
      sender,
      receiver: receiverId,
      content: content.trim(),
      read: false,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "fullName name username profilePicture")
      .populate("receiver", "fullName name username profilePicture");

    const receiverSocketId = global.onlineUsers?.get(receiverId.toString());
    if (receiverSocketId && req.app.get("io")) {
      req.app.get("io").to(receiverSocketId).emit("receiveMessage", {
        message: populatedMessage,
      });
    }

    const senderSocketId = global.onlineUsers?.get(sender.toString());
    if (senderSocketId && req.app.get("io")) {
      req.app.get("io").to(senderSocketId).emit("messageSent", {
        message: populatedMessage,
      });
    }

    res.status(201).json({
      success: true,
      data: populatedMessage,
    });
  } catch (err) {
    console.error("Send message error:", err);
    res.status(500).json({
      success: false,
      message: "Server error sending message",
    });
  }
};

export const getChatMessages = async (req, res) => {
  try {
    const userId = req.user._id;
    const otherUserId = req.params.id;

    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId },
      ],
    })
      .populate("sender", "fullName name username profilePicture")
      .populate("receiver", "fullName name username profilePicture")
      .sort({ createdAt: 1 });

    // Auto mark as read when fetching chat
    await Message.updateMany(
      { sender: otherUserId, receiver: userId, read: false },
      { read: true }
    );

    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (err) {
    console.error("Get messages error:", err);
    res.status(500).json({
      success: false,
      message: "Server error fetching messages",
    });
  }
};

export const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
    })
      .populate(
        "sender",
        "fullName name username profilePicture headline company position"
      )
      .populate(
        "receiver",
        "fullName name username profilePicture headline company position"
      )
      .sort({ createdAt: -1 });

    const conversationsMap = new Map();

    messages.forEach((msg) => {
      const otherUser =
        msg.sender._id.toString() === userId.toString()
          ? msg.receiver
          : msg.sender;

      const otherUserId = otherUser._id.toString();

      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          user: otherUser,
          lastMessage: msg.content,
          lastMessageTime: msg.createdAt,
          unreadCount: 0,
        });
      }

      if (msg.receiver._id.toString() === userId.toString() && !msg.read) {
        conversationsMap.get(otherUserId).unreadCount++;
      }
    });

    const conversations = Array.from(conversationsMap.values()).sort(
      (a, b) => b.lastMessageTime - a.lastMessageTime
    );

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (err) {
    console.error("Get conversations error:", err);
    res.status(500).json({
      success: false,
      message: "Server error fetching conversations",
    });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    const { senderId } = req.body;

    if (!senderId) {
      return res.status(400).json({
        success: false,
        message: "Sender ID is required",
      });
    }

    // Mark all unread messages from sender as read
    const result = await Message.updateMany(
      { sender: senderId, receiver: userId, read: false },
      { read: true }
    );

    // Emit socket event to notify sender
    const senderSocketId = global.onlineUsers?.get(senderId.toString());
    if (senderSocketId && req.app.get("io")) {
      req.app.get("io").to(senderSocketId).emit("messagesRead", {
        userId: userId.toString(),
      });
    }

    res.status(200).json({
      success: true,
      message: "Messages marked as read",
      data: { modifiedCount: result.modifiedCount },
    });
  } catch (err) {
    console.error("Mark as read error:", err);
    res.status(500).json({
      success: false,
      message: "Server error marking messages as read",
    });
  }
};

export const markAsUnread = async (req, res) => {
  try {
    const userId = req.user._id;
    const { otherUserId } = req.body;

    if (!otherUserId) {
      return res.status(400).json({
        success: false,
        message: "Other user ID is required",
      });
    }

    // Find the most recent message from the other user
    const latestMessage = await Message.findOne({
      sender: otherUserId,
      receiver: userId,
    }).sort({ createdAt: -1 });

    if (latestMessage) {
      // Mark it as unread
      latestMessage.read = false;
      await latestMessage.save();

      res.status(200).json({
        success: true,
        message: "Conversation marked as unread",
        data: { messageId: latestMessage._id },
      });
    } else {
      // No messages from that user yet
      res.status(200).json({
        success: true,
        message: "No messages to mark as unread",
        data: null,
      });
    }
  } catch (err) {
    console.error("Mark as unread error:", err);
    res.status(500).json({
      success: false,
      message: "Server error marking conversation as unread",
    });
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { otherUserId } = req.body;

    if (!otherUserId) {
      return res.status(400).json({
        success: false,
        message: "Other user ID is required",
      });
    }

    // Delete all messages between the two users
    const result = await Message.deleteMany({
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
      data: { deletedCount: result.deletedCount },
    });
  } catch (err) {
    console.error("Delete conversation error:", err);
    res.status(500).json({
      success: false,
      message: "Server error deleting conversation",
    });
  }
};

export const blockUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const { blockedUserId } = req.body;

    if (!blockedUserId) {
      return res.status(400).json({
        success: false,
        message: "User ID to block is required",
      });
    }

    // Check if already blocked
    const user = await User.findById(userId);
    if (user.blockedUsers && user.blockedUsers.includes(blockedUserId)) {
      return res.status(400).json({
        success: false,
        message: "User is already blocked",
      });
    }

    // Add to blocked users list
    await User.findByIdAndUpdate(
      userId,
      { $addToSet: { blockedUsers: blockedUserId } },
      { new: true }
    );

    // Update connection status if exists
    await Connection.updateMany(
      {
        $or: [
          { userId, connectionUserId: blockedUserId },
          { userId: blockedUserId, connectionUserId: userId },
        ],
      },
      { status: "blocked" }
    );

    res.status(200).json({
      success: true,
      message: "User blocked successfully",
    });
  } catch (err) {
    console.error("Block user error:", err);
    res.status(500).json({
      success: false,
      message: "Server error blocking user",
    });
  }
};

export const muteConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { otherUserId } = req.body;

    if (!otherUserId) {
      return res.status(400).json({
        success: false,
        message: "Other user ID is required",
      });
    }

    // Check if already muted
    const user = await User.findById(userId);
    if (user.mutedConversations && user.mutedConversations.includes(otherUserId)) {
      return res.status(400).json({
        success: false,
        message: "Conversation is already muted",
      });
    }

    // Add to muted conversations list
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $addToSet: { mutedConversations: otherUserId } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Conversation muted successfully",
      data: { mutedConversations: updatedUser.mutedConversations },
    });
  } catch (err) {
    console.error("Mute conversation error:", err);
    res.status(500).json({
      success: false,
      message: "Server error muting conversation",
    });
  }
};

export const unmuteConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { otherUserId } = req.body;

    if (!otherUserId) {
      return res.status(400).json({
        success: false,
        message: "Other user ID is required",
      });
    }

    // Remove from muted conversations list
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $pull: { mutedConversations: otherUserId } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Conversation unmuted successfully",
      data: { mutedConversations: updatedUser.mutedConversations },
    });
  } catch (err) {
    console.error("Unmute conversation error:", err);
    res.status(500).json({
      success: false,
      message: "Server error unmuting conversation",
    });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user._id;

    const unreadCount = await Message.countDocuments({
      receiver: userId,
      read: false,
    });

    res.status(200).json({
      success: true,
      data: { unreadCount },
    });
  } catch (err) {
    console.error("Get unread count error:", err);
    res.status(500).json({
      success: false,
      message: "Server error getting unread count",
    });
  }
};

export const removeConnection = async (req, res) => {
  try {
    const userId = req.user._id;
    const { connectionUserId } = req.body;

    if (!connectionUserId) {
      return res.status(400).json({
        success: false,
        message: "Connection user ID is required",
      });
    }

    await Connection.updateMany(
      {
        $or: [
          { userId, connectionUserId },
          { userId: connectionUserId, connectionUserId: userId },
        ],
      },
      { status: "removed" }
    );

    res.status(200).json({
      success: true,
      message: "Connection removed successfully",
    });
  } catch (error) {
    console.error("Remove connection error:", error);
    res.status(500).json({
      success: false,
      message: "Server error removing connection",
    });
  }
};