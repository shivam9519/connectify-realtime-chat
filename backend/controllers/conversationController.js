import Conversation from "../models/Conversation.js";
import User from "../models/User.js";

// CREATE OR GET PRIVATE CONVERSATION
export const createConversation = async (req, res) => {
    try {
        const { receiverId } = req.body;
        const senderId = req.user.id;
        console.log("Sender ID:", senderId);
        console.log("Receiver ID:", receiverId);
        console.log("Authenticated User:", req.user);

        // 1. Validate receiver ID
        if (!receiverId) {
            return res.status(400).json({
                success: false,
                message: "Receiver ID is required"
            });
        }

        // 2. Prevent chatting with yourself
        if (senderId === receiverId) {
            return res.status(400).json({
                success: false,
                message: "You cannot chat with yourself"
            });
        }

        // 3. Check whether receiver exists
        const receiver = await User.findById(receiverId);

        if (!receiver) {
            return res.status(404).json({
                success: false,
                message: "Receiver not found"
            });
        }

        // 4. Find an existing conversation
        let conversation = await Conversation.findOne({
            participants: {
                $all: [senderId, receiverId],
                $size: 2
            }
        });

        // 5. Create if it doesn't exist
       if (!conversation) {
            conversation = new Conversation({
                participants: [senderId, receiverId]
            });

            await conversation.save();
            }

        return res.status(200).json({
            success: true,
            message: "Conversation retrieved successfully",
            conversation
        });

    } catch (error) {
        console.error("Conversation Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid receiver ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};