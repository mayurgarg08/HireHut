import Connection from "../models/Connection.js";

// Send Request
export const sendConnectionRequest = async (req, res) => {
  try {
    const userId = req.user._id;
    const { connectionUserId } = req.body;

    // Check if already exists
    const exists = await Connection.findOne({
      userId,
      connectionUserId,
      status: { $in: ["pending", "accepted"] },
    });

    if (exists)
      return res
        .status(400)
        .json({
          success: false,
          message: "Already connected / request pending",
        });

    await Connection.create({ userId, connectionUserId, status: "pending" });

    res.status(201).json({ success: true, message: "Request sent" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get Pending Requests Received
export const getReceivedRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const requests = await Connection.find({
      connectionUserId: userId,
      status: "pending",
    }).populate("userId", "name fullName headline profilePhoto"); // include both

    // normalize populated user shape so frontend can read userId.fullName reliably
    const normalized = requests.map((r) => {
      const user = r.userId || {};
      const userObj = user.toObject ? user.toObject() : user;
      return {
        ...r.toObject(),
        userId: {
          ...userObj,
          fullName: userObj.fullName || userObj.name || "User",
        },
      };
    });

    res.status(200).json({ success: true, data: normalized });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Accept Request
export const acceptConnectionRequest = async (req, res) => {
  try {
    const requestId = req.params.id;

    const request = await Connection.findByIdAndUpdate(
      requestId,
      { status: "accepted", connectedOn: Date.now() },
      { new: true }
    );

    // Create the reverse entry
    await Connection.create({
      userId: request.connectionUserId,
      connectionUserId: request.userId,
      status: "accepted",
      connectedOn: Date.now(),
    });

    res.status(200).json({ success: true, message: "Connection accepted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const addConnection = async (req, res) => {
  try {
    const { connectionUserId } = req.body;
    const userId = req.user._id;

    const exists = await Connection.findOne({ userId, connectionUserId });
    if (exists) return res.json({ success: true });

    const connection = new Connection({ userId, connectionUserId });
    await connection.save();

    res.json({ success: true });
  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ success: false, message: "Error creating connection" });
  }
};

// Reject Request
export const rejectConnectionRequest = async (req, res) => {
  try {
    const requestId = req.params.id;

    await Connection.findByIdAndUpdate(requestId, { status: "rejected" });

    res.status(200).json({ success: true, message: "Request rejected" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get My Accepted Connections
export const getMyConnections = async (req, res) => {
  try {
    const userId = req.user._id;

    const connections = await Connection.find({ userId, status: "accepted" })
      .populate(
        "connectionUserId",
        "name fullName headline company position location profilePhoto"
      )
      .sort({ connectedOn: -1 });

    const normalized = connections.map((r) => {
      const user = r.connectionUserId || {};
      const userObj = user.toObject ? user.toObject() : user;
      return {
        ...r.toObject(),
        connectionUserId: {
          ...userObj,
          fullName: userObj.fullName || userObj.name || "User",
        },
      };
    });

    res.status(200).json({ success: true, data: normalized });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Remove Connection
export const removeConnection = async (req, res) => {
  try {
    const userId = req.user._id;
    const { connectionUserId } = req.body;

    await Connection.updateMany(
      {
        $or: [
          { userId, connectionUserId },
          { userId: connectionUserId, connectionUserId: userId },
        ],
      },
      { status: "removed" }
    );

    res.status(200).json({ success: true, message: "Connection removed" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getSentRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const requests = await Connection.find({
      userId,
      status: "pending",
    }).populate("connectionUserId", "name fullName headline profilePhoto");

    const normalized = requests.map((r) => {
      const user = r.connectionUserId || {};
      const userObj = user.toObject ? user.toObject() : user;
      return {
        ...r.toObject(),
        connectionUserId: {
          ...userObj,
          fullName: userObj.fullName || userObj.name || "User",
        },
      };
    });

    res.status(200).json({ success: true, data: normalized });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
