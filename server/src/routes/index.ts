import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import doctorApplicationRoutes from "./doctor-application.routes.js";
import slotRoutes from "../modules/slots/slot.routes.js";

const router = Router();

// Authentication
router.use("/auth", authRoutes);

// Doctor and Operator Applications
router.use("/doctor-applications", doctorApplicationRoutes);

// Doctor Slot Management
router.use("/slots", slotRoutes);

export default router;
