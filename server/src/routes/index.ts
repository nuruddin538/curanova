import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import homeRoutes from "../modules/home/home.routes.js";
import doctorApplicationRoutes from "./doctor-application.routes.js";
import slotRoutes from "../modules/slots/slot.routes.js";
import userProfileRoutes from "./user-profile.routes.js";
import publicDoctorRoutes from "../modules/doctors/public-doctor.routes.js";
import supportRoutes from "../modules/support/support.routes.js";
import contactRoutes from "./contact.routes.js";
import patientDashboardRoutes from "./patient-dashboard.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/home", homeRoutes);
router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/slots", slotRoutes);
router.use("/user-profile", userProfileRoutes);
// Public Support and Contact
router.use("/support", supportRoutes);
// Public doctors catalog
router.use("/doctors", publicDoctorRoutes);
// Public Contact and Support Tickets
router.use("/contact", contactRoutes);
router.use("/patient-dashboard", patientDashboardRoutes);

export default router;
