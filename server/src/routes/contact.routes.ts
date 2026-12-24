import { Router } from "express";
import { createSupportTicket } from "../controllers/contact.controller.js";

const router = Router();

router.post("/tickets", createSupportTicket);

export default router;
