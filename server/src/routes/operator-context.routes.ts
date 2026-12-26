import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { getOperatorContext } from "../controllers/operator-context.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getOperatorContext);

export default router;
