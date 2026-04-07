import express from "express";
import mongoose from "mongoose";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./src/lib/db.ts";
import dotenv from "dotenv";
import authRoutes from "./src/api/auth.ts";
import clientRoutes from "./src/api/clients.ts";
import serviceRoutes from "./src/api/services.ts";
import appointmentRoutes from "./src/api/appointments.ts";
import invoiceRoutes from "./src/api/invoices.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Connect to Database
  await connectDB().catch((err) =>
    console.error("MongoDB connection error:", err),
  );

  app.use(express.json());

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/clients", clientRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/invoices", invoiceRoutes);

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // DB Status check
  app.get("/api/db-status", (req, res) => {
    const state = mongoose.connection.readyState;
    const states = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };
    res.json({
      status: states[state as keyof typeof states],
      connected: state === 1,
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
