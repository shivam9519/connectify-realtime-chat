import express from "express";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import connectDB from "./config/db.js";
import initializeSocket from "./socket/socketHandler.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(express.json());

import cors from "cors";

app.use(cors({
  origin: "http://localhost:5173"
}));
// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);

// Health check
app.get("/", (req, res) => {
    res.status(200).send("Welcome to Connectify Backend!");
});

// API test
app.get("/api/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Connectify API is working!"
    });
});

// POST test
app.post("/api/test", (req, res) => {
    console.log("Received data:", req.body);

    res.status(200).json({
        success: true,
        message: "Data received successfully"
    });
});

// Create HTTP server
const httpServer = http.createServer(app);

// Initialize Socket.IO
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// IMPORTANT: Connect Socket.IO with your socket handler
initializeSocket(io);

// Start server
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        httpServer.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log("Socket.IO server initialized successfully");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();