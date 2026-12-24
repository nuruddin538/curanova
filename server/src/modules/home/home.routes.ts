import { Router } from "express";

import {
  getFeaturedDoctors,
  getHomeDepartments,
  getHomeMetrics,
} from "./home.controller.js";

const router = Router();

router.get("/featured-doctors", getFeaturedDoctors);
router.get("/departments", getHomeDepartments);
router.get("/metrics", getHomeMetrics);

export default router;
