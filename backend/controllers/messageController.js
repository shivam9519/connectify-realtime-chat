import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

// SEND MESSAGE
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, content } = req.body;
    const senderId = req.user.id;

    if (!conversationId || !content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Conversation ID and message content are required"
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found"
      });
    }

    const isParticipant = conversation.participants.some(
      id => id.toString() === senderId
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not a participant in this conversation"
      });
    }

    const message = await Message.create({
      conversationId,
      sender: senderId,
      content: content.trim(),
      readBy: [senderId]
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message
    });

  } catch (error) {
    console.error("Send Message Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// GET CHAT HISTORY
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found"
      });
    }

    const isParticipant = conversation.participants.some(
      id => id.toString() === userId
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this conversation"
      });
    }

    const messages = await Message.find({ conversationId })
      .populate("sender", "username email")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages
    });

  } catch (error) {
    console.error("Get Messages Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};