import { Router } from "express";

import { USER_ROLES } from "../config/constants.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

import { getDoctorDashboardOverview } from "../controllers/doctor-dashboard.controller.js";

const router = Router();

router.use(authenticate, authorize(USER_ROLES.DOCTOR));

router.get("/overview", getDoctorDashboardOverview);

export default router;
