import { Router } from "express";

import {
  getAdminAuditLogDetails,
  getAdminAuditLogs,
} from "../controllers/admin-audit-log.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminAuditLogs);
router.get("/:logId", getAdminAuditLogDetails);

export default router;
