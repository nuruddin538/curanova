import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/require-admin.middleware.js";

import {
  getAdminDepartments,
  createAdminDepartment,
  updateAdminDepartment,
  deleteAdminDepartment,
} from "../controllers/admin-department.controller.js";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminDepartments);
router.post("/", createAdminDepartment);
router.patch("/:departmentId", updateAdminDepartment);
router.delete("/:departmentId", deleteAdminDepartment);

export default router;
