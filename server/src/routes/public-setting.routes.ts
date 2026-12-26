import { Router } from "express";

import { getPublicPlatformSettings } from "../controllers/public-setting.controller.js";

const router = Router();

router.get("/", getPublicPlatformSettings);

export default router;
