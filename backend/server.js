import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
dotenv.config();

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
// Connect to MongoDB before starting the server
const startServer = async () => {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.get("/", (req, res) => {
         res.send("Welcome to Connectify Backend!");
    });
    app.get("/api/test", (req, res) => {
    res.status(200).json({
            success: true,
            message: "Connectify API is working!"
        });
    });
    

    app.post("/api/test", (req, res) => {
        console.log(req.body);

        res.status(200).json({
            success: true,
            message: "Data received successfully"
        });
    });

   
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();