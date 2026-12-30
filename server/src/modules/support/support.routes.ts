import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { createDashboardSupportTicket } from "./support.controller.js";

const router = Router();

// Logged-in patients, doctors and operators submit tickets from their dashboard.
router.post("/tickets", authenticate, createDashboardSupportTicket);

export default router;
