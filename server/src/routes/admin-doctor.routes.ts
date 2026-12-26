import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import {
  getAdminDoctors,
  getAdminDoctorDetails,
  updateSpecialistVerification,
  updateDoctorAccountStatus,
} from "../controllers/admin-doctor.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getAdminDoctors);
router.get("/:doctorId", getAdminDoctorDetails);

router.patch(
  "/:doctorId/specialist-verification",
  updateSpecialistVerification
);

router.patch("/:doctorId/account-status", updateDoctorAccountStatus);

export default router;
