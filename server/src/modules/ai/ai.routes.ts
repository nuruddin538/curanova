import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { sendAIMessage } from "./ai.controller.js";

const router = Router();

const aiChatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please wait a few minutes and try again.",
  },
});

router.post("/chat", authenticate, aiChatLimiter, sendAIMessage);

export default router;
