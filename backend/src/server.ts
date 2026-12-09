
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDB } from "./config/database";
import { bootstrapAdmin } from "./config/bootstrapAdmin";

import authRoutes from "./routes/authRoutes";
import postRoutes from "./routes/postRoutes";
import categoryRoutes from "./routes/categoryRoutes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    message: "SimpleBlog API is running 🚀"
  });
});

app.get("/api/test", (_req, res) => {
  res.json({
    success: true,
    message: "API is working perfectly 🚀"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/categories", categoryRoutes);

// Backward compatibility
app.use("/posts", postRoutes);

app.use((_req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

const startServer = async () => {
  try {
    await connectDB();
    await bootstrapAdmin();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
