import { Router } from "express";

import {
  getAdminSettings,
  updateAdminSettings,
} from "../controllers/admin-setting.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminSettings);
router.patch("/", updateAdminSettings);

export default router;
