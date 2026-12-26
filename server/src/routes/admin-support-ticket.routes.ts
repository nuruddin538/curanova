import { Router } from "express";

import {
  getAdminSupportTicketDetails,
  getAdminSupportTickets,
  updateAdminSupportTicketStatus,
} from "../controllers/admin-support-ticket.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminSupportTickets);
router.get("/:ticketId", getAdminSupportTicketDetails);
router.patch("/:ticketId/status", updateAdminSupportTicketStatus);

export default router;
