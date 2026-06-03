const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { getClerkAuthMiddleware, requireAuthAndUser } = require("./middleware/auth");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Health check (no auth needed) - must be before Clerk middleware
app.get("/", (req, res) => {
  res.json({ status: "Backend running" });
});

// --- Clerk auth middleware (global) ---
// This extracts auth info from Authorization header or cookies
let clerkMiddleware = null;

try {
  clerkMiddleware = getClerkAuthMiddleware();
  app.use(clerkMiddleware);
  console.log("✅ Clerk authentication middleware applied globally");
} catch (error) {
  console.error("❌ Failed to initialize Clerk auth:", error.message);
  console.error("⚠️  Server will start but protected routes will fail");
  console.error("Make sure CLERK_SECRET_KEY is set in your environment variables");

  // ✅ On Vercel: return a helpful error on requests
  if (process.env.VERCEL === "1") {
    app.use((req, res, next) => {
      return res.status(500).json({
        success: false,
        error: "Clerk auth failed to initialize on server",
        detail: error.message,
      });
    });
  }
  // ✅ For Railway/local: allow server to start for health checks
  // Protected routes will fail gracefully with 500 errors
}

// Test routes (keep for now, can remove later)
const Test = require("./models/Test");

app.post("/api/test", async (req, res) => {
  try {
    const testDoc = new Test({
      message: req.body.message || "Test message from backend",
    });
    await testDoc.save();
    res.json({ success: true, data: testDoc });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/test", async (req, res) => {
  try {
    const tests = await Test.find();
    res.json({ success: true, count: tests.length, data: tests });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Protected routes - use real Clerk authentication
const logsRouter = require("./routes/logs");
app.use("/api/logs", requireAuthAndUser, logsRouter);

const cycleRouter = require("./routes/cycle");
app.use("/api/cycle", requireAuthAndUser, cycleRouter);

// Plant garden routes
const plantRouter = require("./routes/plant");
app.use("/api/plant", requireAuthAndUser, plantRouter);

// Monthly reports routes
const reportsRouter = require("./routes/reports");
app.use("/api/reports", requireAuthAndUser, reportsRouter);

const chatRouter = require("./routes/chat");
app.use("/api/chat", requireAuthAndUser, chatRouter);

const insightsRouter = require("./routes/insights");
app.use("/api/insights", requireAuthAndUser, insightsRouter);

const affirmationsRouter = require("./routes/affirmations");
app.use("/api/affirmations", requireAuthAndUser, affirmationsRouter);

// --- MongoDB connection (serverless-safe-ish) ---
// Prevent creating multiple connections across hot reloads / function invocations
let mongoConnected = false;

async function connectMongo() {
  if (mongoConnected) return;
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("❌ MONGO_URI is missing in environment variables");
    console.error("⚠️  Server will start but database operations will fail");
    return;
  }

  try {
    await mongoose.connect(uri);
    mongoConnected = true;
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    console.error("⚠️  Server will start but database operations will fail");
  }
}

// Ensure DB is connected before handling requests that hit DB
app.use(async (req, res, next) => {
  await connectMongo();
  next();
});

// ✅ Export app for Vercel serverless function and testing
module.exports = app;

// ✅ Only listen locally or on Railway (Vercel will handle running it)
const PORT = process.env.PORT || 5000;
if (process.env.VERCEL !== "1") {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 Health check: http://localhost:${PORT}/`);
  });
}
