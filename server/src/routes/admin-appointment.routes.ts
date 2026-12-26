import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

import {
  getAdminAppointments,
  getAdminAppointmentDetails,
  updateAdminAppointmentStatus,
} from "../controllers/admin-appointment.controller.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminAppointments);
router.get("/:appointmentId", getAdminAppointmentDetails);
router.patch("/:appointmentId/status", updateAdminAppointmentStatus);

export default router;
