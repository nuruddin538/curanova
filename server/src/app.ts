import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";

import cors, { type CorsOptions } from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import apiRoutes from "./routes/index.js";
import { env } from "./config/env.js";

const app = express();

// ============================================
// CORS CONFIGURATION
// ============================================

const normalizeOrigin = (value: string): string | null => {
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
};

const configuredOrigins = [
  env.CLIENT_URL,
  ...(env.CORS_ORIGINS ?? "").split(","),
  // The production frontend shown in the CuraNova deployment.
  "https://curanova-client.vercel.app",
  "https://curanova.com",
  "https://www.curanova.com",
  // Local development origins.
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

const allowedOrigins = new Set(
  configuredOrigins
    .map(normalizeOrigin)
    .filter((origin): origin is string => Boolean(origin))
);

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Requests without an Origin header are server-to-server/CLI requests.
    if (!origin) {
      callback(null, true);
      return;
    }

    const normalizedOrigin = normalizeOrigin(origin);
    const isAllowedVercelPreview =
      /^https:\/\/curanova-client(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);

    if (
      normalizedOrigin &&
      (allowedOrigins.has(normalizedOrigin) || isAllowedVercelPreview)
    ) {
      callback(null, true);
      return;
    }

    // Do not throw here: a rejected origin should receive no CORS permission.
    callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
    "X-Requested-With",
  ],
  optionsSuccessStatus: 204,
  maxAge: 86400,
};

// CORS must run before other middleware and API routes so preflight and
// error responses also carry the appropriate Access-Control-Allow-Origin.
app.use(cors(corsOptions));

// ============================================
// SECURITY MIDDLEWARE
// ============================================

app.use(helmet());

// ============================================
// BODY PARSER
// ============================================

app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ============================================
// API RATE LIMITER
// ============================================

const apiLimiter = rateLimit({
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
