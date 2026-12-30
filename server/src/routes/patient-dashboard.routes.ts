import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { USER_ROLES } from "../config/constants.js";
import savedSpecialistRoutes from "./saved-specialist.routes.js";

import {
  getMyAppointments,
  cancelMyAppointment,
  getMyPayments,
  getMyPaymentReceipt,
} from "../controllers/patient-dashboard.controller.js";

const router = Router();

// Every patient-dashboard endpoint requires a valid JWT and PATIENT role.
router.use(authenticate, authorize(USER_ROLES.PATIENT));

router.get("/appointments", getMyAppointments);
router.patch("/appointments/:appointmentId/cancel", cancelMyAppointment);
router.get("/payments", getMyPayments);
router.get("/payments/:paymentId/receipt", getMyPaymentReceipt);

// Patient-owned saved specialists / wishlist.
router.use("/saved-specialists", savedSpecialistRoutes);

export default router;
