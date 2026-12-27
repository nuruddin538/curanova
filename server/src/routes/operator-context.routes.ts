import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { USER_ROLES } from "../config/constants.js";
import { getOperatorContext } from "../controllers/operator-context.controller.js";

const router = Router();

router.use(authenticate, authorize(USER_ROLES.OPERATOR));

router.get("/", getOperatorContext);

export default router;
