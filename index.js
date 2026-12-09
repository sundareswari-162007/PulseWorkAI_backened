import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { protect } from "./middleware/auth.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
app.set("trust proxy", 1);
const rawClientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const clientOrigins = rawClientUrl.split(",").map(u => {
  const trimmed = u.trim();
  try { return new URL(trimmed).origin; } catch { return trimmed; }
});
app.use(cors({ origin: clientOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve("uploads")));
app.get("/api/health", (_req, res) => res.json({ status: "ok", name: "PulseWorks AI API" }));
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/tasks", protect, taskRoutes);
app.use("/api/v1/admin", protect, adminRoutes);
app.use(errorHandler);

const PORT = process.env.PORT || 5001;
connectDB().then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch(err => { console.error("Database connection failed:", err.message); process.exit(1); });
