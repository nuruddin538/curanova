import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";

import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import authRoutes from "./modules/auth/auth.routes.js";
import doctorApplicationRoutes from "./routes/doctor-application.routes.js";

import { env } from "./config/env.js";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Root route
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to CuraNova API",
    version: "1.0.0",
  });
});

// Authentication routes
app.use("/api/v1/auth", authRoutes);

// Doctor / Operator application routes
app.use("/api/v1/doctor-applications", doctorApplicationRoutes);

// Health check route
app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CuraNova API is running",
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Global error handler
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("API Error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
