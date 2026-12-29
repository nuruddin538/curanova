import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";
import {
  createAdminClinic,
  getAdminClinics,
  updateAdminClinic,
} from "../controllers/admin-clinic.controller.js";

const router = Router();
router.use(authenticate, requireAdmin);
router.get("/", getAdminClinics);
router.post("/", createAdminClinic);
router.patch("/:clinicId", updateAdminClinic);
export default router;
