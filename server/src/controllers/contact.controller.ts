import type { RequestHandler } from "express";

import SupportTicket from "../models/support-ticket.model.js";
import { createSupportTicketSchema } from "../validators/contact.validator.js";

export const createSupportTicket: RequestHandler = async (req, res, next) => {
  try {
    // Validate incoming request data.
    const validation = createSupportTicketSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check your contact form information.",
        errors: validation.error.flatten(),
      });
      return;
    }

    // Extract validated data.
    const { name, email, subject, message } = validation.data;

    // Create support ticket.
    const ticket = await SupportTicket.create({
      name,
      email,
      subject,
      message,
      status: "open",
      source: "contact_page",
    });

    // Ensure ticket was created successfully.
    if (!ticket) {
      res.status(500).json({
        success: false,
        message: "Unable to create your support ticket. Please try again.",
      });
      return;
    }

    // Return successful response.
    res.status(201).json({
      success: true,
      message:
        "Your support request has been submitted successfully. Our team will review it.",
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
