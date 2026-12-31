import jwt from "jsonwebtoken";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// userId -> Set of active socket IDs
const onlineUsers = new Map();

const initializeSocket = (io) => {

  // Authenticate socket connections
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token missing"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.id || decoded.userId;

      if (!userId) {
        return next(new Error("Invalid authentication token"));
      }

      socket.userId = userId.toString();
      next();

    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });


  // Handle connections
  io.on("connection", (socket) => {

    console.log("User connected:", socket.userId);

    // Track active connections
    if (!onlineUsers.has(socket.userId)) {
      onlineUsers.set(socket.userId, new Set());
    }

    onlineUsers.get(socket.userId).add(socket.id);

    // Send current online users to everyone
    const emitOnlineUsers = () => {
      io.emit("online_users", Array.from(onlineUsers.keys()));
    };

    emitOnlineUsers();


    // Join conversation
    socket.on("join_conversation", async (conversationId, callback) => {
      try {
        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return callback?.({
            success: false,
            message: "Conversation not found",
          });
        }

        const isParticipant = conversation.participants.some(
          (id) => id.toString() === socket.userId
        );

        if (!isParticipant) {
          return callback?.({
            success: false,
            message: "Not authorized",
          });
        }

        socket.join(conversationId.toString());

        callback?.({
          success: true,
          message: "Joined conversation",
        });

      } catch (error) {
        console.error("Join conversation error:", error);

        callback?.({
          success: false,
          message: "Could not join conversation",
        });
      }
    });


    // Send message
    socket.on("send_message", async (data, callback) => {
      try {
        const { conversationId, content } = data;

        if (
          !conversationId ||
          typeof content !== "string" ||
          !content.trim()
        ) {
          return callback?.({
            success: false,
            message: "Invalid message data",
          });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return callback?.({
            success: false,
            message: "Conversation not found",
          });
        }

        const isParticipant = conversation.participants.some(
          (id) => id.toString() === socket.userId
        );

        if (!isParticipant) {
          return callback?.({
            success: false,
            message: "Not authorized",
          });
        }

        const message = await Message.create({
          conversationId,
          sender: socket.userId,
          content: content.trim(),
          readBy: [socket.userId],
        });

        const populatedMessage = await message.populate(
          "sender",
          "username email"
        );

        io.to(conversationId.toString()).emit(
          "receive_message",
          populatedMessage
        );

        callback?.({
          success: true,
          message: "Message sent",
          data: populatedMessage,
        });

      } catch (error) {
        console.error("Send message error:", error);

        callback?.({
          success: false,
          message: "Message could not be sent",
        });
      }
    });


    // Handle disconnection
    socket.on("disconnect", () => {

      const userSockets = onlineUsers.get(socket.userId);

      if (userSockets) {
        userSockets.delete(socket.id);

        // Only mark offline when all devices disconnect
        if (userSockets.size === 0) {
          onlineUsers.delete(socket.userId);
        }
      }

      emitOnlineUsers();

      console.log("User disconnected:", socket.userId);
    });

  });
};

export default initializeSocket;