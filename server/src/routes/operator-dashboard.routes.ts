import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { USER_ROLES } from "../config/constants.js";
import { uploadPdf } from "../middlewares/pdf-upload.middleware.js";

import {
  downloadConsultationAttachment,
  uploadConsultationAttachment,
} from "../controllers/operator-attachment.controller.js";

import {
  getOperatorOverview,
  createOperatorSlot,
  getOperatorSlots,
  updateOperatorSlot,
  removeOperatorSlot,
  getOperatorQueue,
  getOperatorAppointmentDetails,
  updateOperatorAttendance,
  updateOperatorAppointmentProgress,
  createOperatorPrescription,
  createOperatorConsultationNote,
  getOperatorAnalytics,
} from "../controllers/operator-dashboard.controller.js";

const router = Router();

// Every operator-dashboard endpoint requires a valid JWT and OPERATOR role.
router.use(authenticate, authorize(USER_ROLES.OPERATOR));

// Consultation attachment upload and download
router.post(
  "/appointments/:appointmentId/attachments",
  uploadPdf,
  uploadConsultationAttachment
);

router.get("/attachments/download", downloadConsultationAttachment);

// Overview
router.get("/overview", getOperatorOverview);

// Schedule and slots
router.route("/slots").get(getOperatorSlots).post(createOperatorSlot);

router
  .route("/slots/:slotId")
  .patch(updateOperatorSlot)
  .delete(removeOperatorSlot);

// Patient queue
router.get("/queue", getOperatorQueue);

// Appointment details and actions
router.get("/appointments/:appointmentId", getOperatorAppointmentDetails);

router.patch(
  "/appointments/:appointmentId/attendance",
  updateOperatorAttendance
);

router.patch(
  "/appointments/:appointmentId/progress",
  updateOperatorAppointmentProgress
);

// Prescriptions and consultation notes
router.post(
  "/appointments/:appointmentId/prescriptions",
  createOperatorPrescription
);

router.post(
  "/appointments/:appointmentId/notes",
  createOperatorConsultationNote
);

// Analytics
router.get("/analytics", getOperatorAnalytics);

export default router;
