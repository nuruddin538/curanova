import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import doctorRoutes from "../modules/doctors/doctor.routes.js";
import departmentPublicRoutes from "../modules/departments/department.public.routes.js";

import doctorApplicationRoutes from "./doctor-application.routes.js";
import slotRoutes from "../modules/slots/slot.routes.js";
import userProfileRoutes from "./user-profile.routes.js";

const router = Router();

router.use("/auth", authRoutes);

router.use("/doctor-applications", doctorApplicationRoutes);

router.use("/doctors", doctorRoutes);

router.use("/departments", departmentPublicRoutes);

router.use("/slots", slotRoutes);

router.use("/user-profile", userProfileRoutes);

export default router;
