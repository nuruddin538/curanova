import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";

import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import apiRoutes from "./routes/index.js";
import { env } from "./config/env.js";

const app = express();

// ============================================
// SECURITY MIDDLEWARE
// ============================================

app.use(helmet());

// ============================================
// CORS CONFIGURATION
// ============================================

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ============================================
// BODY PARSER
// ============================================

app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ============================================
// API RATE LIMITER
// ============================================

const apiLimiter = rateLimit({
  // CuraNova's frontend makes several API calls during page and dashboard
  // initialization. 100 requests per 15 minutes was too restrictive for
  // normal authenticated use, especially during local development.
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS" || req.path === "/v1/health",
  message: {
    success: false,
    message: "Too many requests. Please wait a moment and try again.",
  },
});

app.use("/api", apiLimiter);

// ============================================
// ROOT ROUTE
// ============================================

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to CuraNova API",
    version: "1.0.0",
  });
});

// ============================================
// API V1 ROUTES
// ============================================

app.use("/api/v1", apiRoutes);

// ============================================
// HEALTH CHECK
// ============================================

app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CuraNova API is running",
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// ============================================
// 404 HANDLER
// ============================================

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// ============================================
// GLOBAL ERROR HANDLER
// ============================================

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("API Error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
