import { Router } from "express";

import { getFeaturedDoctors, getHomeMetrics } from "./doctor.controller.js";

const router = Router();

router.get("/featured", getFeaturedDoctors);
router.get("/home-metrics", getHomeMetrics);

export default router;
