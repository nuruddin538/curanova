import { Router } from "express";

import { getPublicDepartments } from "./department.public.controller.js";

const router = Router();

router.get("/", getPublicDepartments);

export default router;
