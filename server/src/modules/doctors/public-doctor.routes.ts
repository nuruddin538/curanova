import { Router } from "express";
import {
  getAllDoctors,
  getPublicDoctorById,
} from "./public-doctor.controller.js";

const router = Router();

// Public doctor catalog
router.get("/", getAllDoctors);
router.get("/:doctorId", getPublicDoctorById);

export default router;
