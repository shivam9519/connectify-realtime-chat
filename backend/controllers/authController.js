import User from "../models/User.js";
import bcrypt from "bcryptjs";

// REGISTER USER
export const registerUser = async (req, res) => {
    try {
        // 1. Extract data from request body
        const { username, email, password } = req.body;

        // 2. Validate required fields
        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide username, email and password"
            });
        }

        // 3. Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // 4. Check whether user already exists
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists with this email"
            });
        }

        // 5. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 6. Create new user in MongoDB
        const newUser = await User.create({
            username: username.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        // 7. Send success response
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        // Handle duplicate email error (unique index)
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};