import { Router } from "express";
import {
  getSavedSpecialists,
  getSavedSpecialistIds,
  saveSpecialist,
  removeSavedSpecialist,
} from "../controllers/saved-specialist.controller.js";

const router = Router();

router.get("/", getSavedSpecialists);
router.get("/ids", getSavedSpecialistIds);
router.put("/:doctorId", saveSpecialist);
router.delete("/:doctorId", removeSavedSpecialist);

export default router;
