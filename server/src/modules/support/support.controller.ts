import type { RequestHandler } from "express";

import SupportTicket from "../../models/support-ticket.model.js";
import User from "../../models/user.model.js";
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

/**
 * POST /api/v1/support/tickets (authenticated patient, doctor or operator)
 * The requester identity and role are always taken from the verified session.
 */
export const createDashboardSupportTicket: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const authUser = res.locals.authUser as
      | {
          profileId: string;
          email: string;
          role: "patient" | "doctor" | "operator" | "admin";
        }
      | undefined;

    if (!authUser) {
      res
        .status(401)
        .json({ success: false, message: "Authentication required." });
      return;
    }

    if (!["patient", "doctor", "operator"].includes(authUser.role)) {
      res
        .status(403)
        .json({
          success: false,
          message: "This account cannot create dashboard support tickets.",
        });
      return;
    }

    const validation = createSupportTicketSchema
      .pick({ subject: true, message: true })
      .safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the subject and message.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const profile = await User.findById(authUser.profileId)
      .select("name email")
      .lean();
    const email = profile?.email || authUser.email;
    const name =
      profile?.name?.trim() || email.split("@")[0] || "CuraNova user";

    const ticket = await SupportTicket.create({
      name,
      email,
      subject: validation.data.subject,
      message: validation.data.message,
      userId: authUser.profileId,
      userRole: authUser.role,
      source: "dashboard",
      status: "open",
    });

    res.status(201).json({
      success: true,
      message:
        "Your support ticket has been submitted. The CuraNova support team will review it.",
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
