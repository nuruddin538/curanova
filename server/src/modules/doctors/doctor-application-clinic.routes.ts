import { Router } from "express";
import { getApplicationClinics } from "./doctor-application-clinic.controller.js";

const router = Router();
router.get("/", getApplicationClinics);
export default router;
