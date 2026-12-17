
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";

import { connectDB } from "./config/database";
import { bootstrapAdmin } from "./config/bootstrapAdmin";

import authRoutes from "./routes/authRoutes";
import postRoutes from "./routes/postRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import commentRoutes from "./routes/commentRoutes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const frontendUrl =
  process.env.FRONTEND_URL || "http://localhost:5173";

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin"
    }
  })
);

// CORS
app.use(
  cors({
    origin: frontendUrl
  })
);

// Request body size limit
app.use(express.json({ limit: "1mb" }));

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again later."
  }
});

// Login rate limit
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Please try again later."
  }
});

// Apply rate limits
app.use("/api/auth/login", authLimiter);
app.use("/api", apiLimiter);

// Health checks
app.get("/", (_req, res) => {
  res.json({
    message: "SimpleBlog API is running"
  });
});

app.get("/api/test", (_req, res) => {
  res.json({
    success: true,
    message: "API is working perfectly"
  });
});

// Serve uploaded media files
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/comments", commentRoutes);

// Backward compatibility
app.use("/posts", postRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Start server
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
