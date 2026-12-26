import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { USER_ROLES } from "../config/constants.js";

import { getOperatorAnalytics } from "../controllers/operator-analytics.controller.js";

const router = Router();

router.get(
  "/operator",
  authenticate,
  authorize(USER_ROLES.OPERATOR),
  getOperatorAnalytics
);

export default router;
