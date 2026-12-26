import { Router } from "express";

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
import contactRoutes from "./contact.routes.js";
import patientDashboardRoutes from "./patient-dashboard.routes.js";
import operatorDashboardRoutes from "./operator-dashboard.routes.js";
import operatorContextRoutes from "./operator-context.routes.js";
import adminDoctorRoutes from "./admin-doctor.routes.js";
import adminOverviewRoutes from "./admin-overview.routes.js";
import adminUserRoutes from "./admin-user.routes.js";
import adminDepartmentRoutes from "./admin-department.routes.js";
import adminAppointmentRoutes from "./admin-appointment.routes.js";
import adminSupportTicketRoutes from "./admin-support-ticket.routes.js";
import adminAuditLogRoutes from "./admin-audit-log.routes.js";
import adminSettingRoutes from "./admin-setting.routes.js";
import publicSettingRoutes from "./public-setting.routes.js";
import appointmentRoutes from "../modules/appointments/appointment.route.js";
import paymentRoutes from "../modules/payments/payment.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/home", homeRoutes);
router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/slots", slotRoutes);
router.use("/user-profile", userProfileRoutes);

// Public catalogs
router.use("/doctors", publicDoctorRoutes);
router.use("/departments", publicDepartmentRoutes);

// AI Assistant
router.use("/ai", aiRoutes);

// Public Support and Contact
router.use("/support", supportRoutes);
router.use("/contact", contactRoutes);

// Patient Dashboard
router.use("/patient-dashboard", patientDashboardRoutes);

// Operator Dashboard
router.use("/operator-dashboard", operatorDashboardRoutes);
router.use("/operator-context", operatorContextRoutes);

// Admin Dashboard
router.use("/admin/doctors", adminDoctorRoutes);
router.use("/admin", adminOverviewRoutes);
router.use("/admin/users", adminUserRoutes);
router.use("/admin/departments", adminDepartmentRoutes);
router.use("/admin/appointments", adminAppointmentRoutes);
router.use("/admin/payments", adminPaymentRoutes);
router.use("/admin/support-tickets", adminSupportTicketRoutes);
router.use("/admin/audit-logs", adminAuditLogRoutes);
router.use("/admin/settings", adminSettingRoutes);

// Public Settings
router.use("/public/settings", publicSettingRoutes);

// Appointments and Payments
router.use("/appointments", appointmentRoutes);
router.use("/payments", paymentRoutes);

export default router;
