import { Router } from "express";
import { getAllDoctors } from "./public-doctor.controller.js";

const router = Router();

// Public doctor catalog
router.get("/", getAllDoctors);

export default router;
