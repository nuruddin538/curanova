import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import {
  getMyAppointments,
  cancelMyAppointment,
  getMyPayments,
  getMyPaymentReceipt,
} from "../controllers/patient-dashboard.controller.js";

const router = Router();

router.use(authenticate);

router.get("/appointments", getMyAppointments);

router.patch("/appointments/:appointmentId/cancel", cancelMyAppointment);

router.get("/payments", getMyPayments);

router.get("/payments/:paymentId/receipt", getMyPaymentReceipt);

export default router;
