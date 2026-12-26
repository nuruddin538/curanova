import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  initiatePayment,
  sslCommerzCancel,
  sslCommerzFail,
  sslCommerzIpn,
  sslCommerzSuccess,
} from "./payment.controller.js";

const router = Router();

// SSLCommerz server callbacks
router.post("/sslcommerz/success", sslCommerzSuccess);
router.post("/sslcommerz/fail", sslCommerzFail);
router.post("/sslcommerz/cancel", sslCommerzCancel);
router.post("/sslcommerz/ipn", sslCommerzIpn);

// Authenticated patient payment initiation
router.post("/initiate", authenticate, initiatePayment);

export default router;
