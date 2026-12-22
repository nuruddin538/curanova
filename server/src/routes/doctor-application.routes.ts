import { Router } from "express";

import {
  createDoctorApplication,
  getMyApplications,
  getAllApplications,
  getSingleApplication,
  reviewDoctorApplication,
} from "../modules/doctors/doctor-application.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

import { USER_ROLES } from "../config/constants.js";

const router = Router();

// Submit a doctor/operator application.
router.post("/", authenticate, createDoctorApplication);

// Get logged-in user's applications.
router.get("/my", authenticate, getMyApplications);

// Admin: Get all applications.
router.get("/", authenticate, authorize(USER_ROLES.ADMIN), getAllApplications);

// Get a single application (owner or admin).
router.get("/:applicationId", authenticate, getSingleApplication);

// Admin: Approve or reject an application.
router.patch(
  "/:applicationId/review",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  reviewDoctorApplication
);

export default router;
