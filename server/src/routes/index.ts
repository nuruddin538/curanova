import { Router } from "express";

import { USER_ROLES } from "../config/constants.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

import adminPaymentRoutes from "./admin-payment.routes.js";
import authRoutes from "../modules/auth/auth.routes.js";
import homeRoutes from "../modules/home/home.routes.js";
import doctorApplicationRoutes from "./doctor-application.routes.js";
import slotRoutes from "../modules/slots/slot.routes.js";
import userProfileRoutes from "./user-profile.routes.js";
import publicDoctorRoutes from "../modules/doctors/public-doctor.routes.js";
import publicDepartmentRoutes from "../modules/departments/department.public.routes.js";
import aiRoutes from "../modules/ai/ai.routes.js";
import supportRoutes from "../modules/support/support.routes.js";
import doctorApplicationClinicRoutes from "../modules/doctors/doctor-application-clinic.routes.js";
import contactRoutes from "./contact.routes.js";
import patientDashboardRoutes from "./patient-dashboard.routes.js";
import operatorDashboardRoutes from "./operator-dashboard.routes.js";
import operatorContextRoutes from "./operator-context.routes.js";
import operatorAnalyticsRoutes from "./operator-analytics.routes.js";
import adminDoctorRoutes from "./admin-doctor.routes.js";
import adminOverviewRoutes from "./admin-overview.routes.js";
import adminUserRoutes from "./admin-user.routes.js";
import adminDepartmentRoutes from "./admin-department.routes.js";
import adminAppointmentRoutes from "./admin-appointment.routes.js";
import adminSupportTicketRoutes from "./admin-support-ticket.routes.js";
import adminAuditLogRoutes from "./admin-audit-log.routes.js";
import { auditAdminMutations } from "../middlewares/admin-audit.middleware.js";
import adminSettingRoutes from "./admin-setting.routes.js";
import publicSettingRoutes from "./public-setting.routes.js";
import appointmentRoutes from "../modules/appointments/appointment.route.js";
import paymentRoutes from "../modules/payments/payment.routes.js";
import doctorDashboardRoutes from "./doctor-dashboard.routes.js";
import adminClinicRoutes from "./admin-clinic.routes.js";
const router = Router();

// ============================================
// Authentication
// ============================================

router.use("/auth", authRoutes);

// ============================================
// Public Routes
// ============================================

router.use("/home", homeRoutes);
router.use("/doctors", publicDoctorRoutes);
router.use("/departments", publicDepartmentRoutes);
router.use("/support", supportRoutes);
router.use("/contact", contactRoutes);
router.use("/public/settings", publicSettingRoutes);

// ============================================
// Doctor Applications
// ============================================

router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/application-clinics", doctorApplicationClinicRoutes);

// ============================================
// User Profile
// ============================================

router.use("/user-profile", authenticate, userProfileRoutes);

// ============================================
// Doctor Dashboard
// ============================================

router.use("/doctor-dashboard", doctorDashboardRoutes);
// ============================================
// User Profile
// ============================================

router.use("/user-profile", authenticate, userProfileRoutes);

// ============================================
// AI Assistant
// ============================================

router.use("/ai", aiRoutes);

// ============================================
// Patient Dashboard
// ============================================

router.use("/patient-dashboard", patientDashboardRoutes);

// ============================================
// Operator Dashboard
// ============================================

router.use("/operator-dashboard", operatorDashboardRoutes);
router.use("/operator-context", operatorContextRoutes);

// ============================================
// Operator Analytics
// GET /api/v1/analytics/operator
// ============================================

router.use("/analytics", operatorAnalyticsRoutes);

// ============================================
// Appointments and Slots
// ============================================

router.use("/appointments", authenticate, appointmentRoutes);
// Slot router protects doctor-management endpoints internally; public availability
// endpoints must remain accessible to patients before authentication.
router.use("/slots", slotRoutes);

// ============================================
// Payments
// ============================================

// Payment gateway callbacks/webhooks may need public access.
// Individual payment routes must enforce authentication
// wherever required.

router.use("/payments", paymentRoutes);

// ============================================
// Admin Routes
// ============================================

router.use(
  "/admin",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  auditAdminMutations
);

router.use("/admin/doctors", adminDoctorRoutes);
router.use("/admin", adminOverviewRoutes);
router.use("/admin/users", adminUserRoutes);
router.use("/admin/departments", adminDepartmentRoutes);
router.use("/admin/clinics", adminClinicRoutes);
router.use("/admin/appointments", adminAppointmentRoutes);
router.use("/admin/payments", adminPaymentRoutes);
router.use("/admin/support-tickets", adminSupportTicketRoutes);
router.use("/admin/audit-logs", adminAuditLogRoutes);
router.use("/admin/settings", adminSettingRoutes);

export default router;
