import { Router } from "express";

import { createSupportTicket } from "./support.controller.js";

const router = Router();

// Public contact form submission
router.post("/tickets", createSupportTicket);

export default router;
