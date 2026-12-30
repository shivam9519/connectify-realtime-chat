import User from "../models/User.js";

// GET ALL USERS
export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({
            _id: { $ne: req.user.id }
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        console.error("Get Users Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};