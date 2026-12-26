import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

import { getAdminOverviewController } from "../controllers/admin-overview.controller.js";

const router = Router();

router.use(authenticate);
router.use(requireAdmin);

router.get("/overview", getAdminOverviewController);

export default router;
