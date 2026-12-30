import jwt from "jsonwebtoken";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const initializeSocket = (io) => {

  // 1. Authenticate every socket connection
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token missing"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Support both JWT payload formats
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


  // 2. Handle socket connections
  io.on("connection", (socket) => {

    console.log("User connected:", socket.userId);
    console.log("Socket ID:", socket.id);


    // 3. Join conversation room
    socket.on("join_conversation", async (conversationId, callback) => {
      try {

        console.log("JOIN EVENT RECEIVED:", conversationId);

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return callback?.({
            success: false,
            message: "Conversation not found"
          });
        }

        // Check whether user belongs to conversation
        const isParticipant = conversation.participants.some(
          (id) => id.toString() === socket.userId
        );

        if (!isParticipant) {
          return callback?.({
            success: false,
            message: "Not authorized for this conversation"
          });
        }

        // Join room
        socket.join(conversationId.toString());

        console.log(`${socket.userId} joined room ${conversationId}`);

        callback?.({
          success: true,
          message: "Joined conversation"
        });

      } catch (error) {
        console.error("Join conversation error:", error);

        callback?.({
          success: false,
          message: "Could not join conversation"
        });
      }
    });


    // 4. Send real-time message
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
            message: "Invalid message data"
          });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return callback?.({
            success: false,
            message: "Conversation not found"
          });
        }

        // Verify sender is a participant
        const isParticipant = conversation.participants.some(
          (id) => id.toString() === socket.userId
        );

        if (!isParticipant) {
          return callback?.({
            success: false,
            message: "Not authorized"
          });
        }

        // Save message in MongoDB
        const message = await Message.create({
          conversationId,
          sender: socket.userId,
          content: content.trim(),
          readBy: [socket.userId]
        });

        // Populate sender details
        const populatedMessage = await message.populate(
          "sender",
          "username email"
        );

        // Broadcast message to conversation room
        io.to(conversationId.toString()).emit(
          "receive_message",
          populatedMessage
        );

        callback?.({
          success: true,
          message: "Message sent",
          data: populatedMessage
        });

      } catch (error) {
        console.error("Send message error:", error);

        callback?.({
          success: false,
          message: "Message could not be sent"
        });
      }
    });


    // 5. Handle disconnection
    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.userId);
    });

  });
};

export default initializeSocket;