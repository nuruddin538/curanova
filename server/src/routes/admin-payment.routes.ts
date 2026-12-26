import { Router } from "express";

import {
  getAdminPaymentDetails,
  getAdminPayments,
} from "../controllers/admin-payment.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminPayments);
router.get("/:paymentId", getAdminPaymentDetails);

export default router;
