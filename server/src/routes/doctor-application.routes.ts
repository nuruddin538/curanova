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

// Submit a doctor or operator application.
router.post("/", authenticate, createDoctorApplication);

// Get applications belonging to the authenticated user.
router.get("/my", authenticate, getMyApplications);

// Admin: retrieve all applications.
router.get("/", authenticate, authorize(USER_ROLES.ADMIN), getAllApplications);

// Retrieve one application.
// The controller checks whether the requester is the owner or admin.
router.get("/:applicationId", authenticate, getSingleApplication);

// Admin: approve or reject an application.
router.patch(
  "/:applicationId/review",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  reviewDoctorApplication
);

export default router;
