import type { RequestHandler } from "express";

import SupportTicket from "../../models/support-ticket.model.js";
import { createSupportTicketSchema } from "../../validators/support-ticket.validator.js";

export const createSupportTicket: RequestHandler = async (req, res, next) => {
  try {
    const validation = createSupportTicketSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the contact form information.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const ticket = await SupportTicket.create({
      ...validation.data,
      status: "open",
      source: "contact_page",
    });

    res.status(201).json({
      success: true,
      message: "Your support request has been submitted successfully.",
      data: {
        ticketId: ticket._id.toString(),
        status: ticket.status,
        createdAt: ticket.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
