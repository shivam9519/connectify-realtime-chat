import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";

dotenv.config();

const app = express();

// Connect to MongoDB before starting the server
const startServer = async () => {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.get("/", (req, res) => {
        res.send("Welcome to Connectify Backend!");
    });

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();