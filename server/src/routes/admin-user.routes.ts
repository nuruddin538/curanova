import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

import {
  getAdminUsers,
  getAdminUserDetails,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "../controllers/admin-user.controller.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminUsers);
router.get("/:userId", getAdminUserDetails);

router.patch("/:userId/role", updateAdminUserRole);
router.patch("/:userId/status", updateAdminUserStatus);

export default router;
