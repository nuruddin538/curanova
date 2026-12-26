import type { RequestHandler } from "express";
import mongoose from "mongoose";

import SupportTicket, {
  type SupportTicketStatus,
} from "../models/support-ticket.model.js";

const TICKET_STATUSES: SupportTicketStatus[] = [
  "open",
  "in-progress",
  "resolved",
  "closed",
];

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

interface TicketSearchCondition {
  name?: RegExp;
  email?: RegExp;
  subject?: RegExp;
  message?: RegExp;
}

interface TicketUser {
  _id: mongoose.Types.ObjectId;
  name?: string;
  email?: string;
}

interface TicketDocument {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  userId?: TicketUser | mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const getRouteParam = (value: string | string[] | undefined): string | null => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  return value.trim();
};

const getPagination = (req: Parameters<RequestHandler>[0]) => {
  const pageValue = Number(req.query.page);
  const limitValue = Number(req.query.limit);

  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, MAX_LIMIT)
      : DEFAULT_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const getSearchConditions = (search: string): TicketSearchCondition[] => {
  if (!search) {
    return [];
  }

  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const regex = new RegExp(escapedSearch, "i");

  return [
    { name: regex },
    { email: regex },
    { subject: regex },
    { message: regex },
  ];
};

/**
 * GET /admin/support-tickets
 * Get all support tickets with pagination, search and filters.
 */
export const getAdminSupportTickets: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const { page, limit, skip } = getPagination(req);

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const status = typeof req.query.status === "string" ? req.query.status : "";

    if (status && !TICKET_STATUSES.includes(status as SupportTicketStatus)) {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket status.",
      });
      return;
    }

    const searchConditions = getSearchConditions(search);

    // Build the queries without passing a custom filter interface
    // into Mongoose's overloaded static methods.
    const ticketsQuery = SupportTicket.find();

    if (status) {
      ticketsQuery.where("status").equals(status);
    }

    if (searchConditions.length > 0) {
      ticketsQuery.or(searchConditions);
    }

    const countQuery = SupportTicket.countDocuments();

    if (status) {
      countQuery.where("status").equals(status);
    }

    if (searchConditions.length > 0) {
      countQuery.or(searchConditions);
    }

    const [tickets, total, statusCounts] = await Promise.all([
      ticketsQuery
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "name email")
        .lean()
        .exec(),

      countQuery.exec(),

      SupportTicket.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const counts: Record<SupportTicketStatus, number> = {
      open: 0,
      "in-progress": 0,
      resolved: 0,
      closed: 0,
    };

    for (const item of statusCounts) {
      const ticketStatus = item._id as SupportTicketStatus;

      if (ticketStatus in counts) {
        counts[ticketStatus] = item.count;
      }
    }

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: "Support tickets retrieved successfully.",
      data: {
        tickets: tickets as TicketDocument[],
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
        counts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /admin/support-tickets/:ticketId
 * Get a single support ticket.
 */
export const getAdminSupportTicketDetails: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const ticketId = getRouteParam(req.params.ticketId);

    if (!ticketId || !mongoose.isValidObjectId(ticketId)) {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
      return;
    }

    // find() + where() avoids the overloaded findById signature issue.
    const ticket = await SupportTicket.find()
      .where("_id")
      .equals(ticketId)
      .populate("userId", "name email")
      .lean()
      .exec();

    const selectedTicket = ticket[0] as TicketDocument | undefined;

    if (!selectedTicket) {
      res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Support ticket retrieved successfully.",
      data: {
        ticket: selectedTicket,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /admin/support-tickets/:ticketId/status
 * Update a support ticket's status.
 */
export const updateAdminSupportTicketStatus: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const ticketId = getRouteParam(req.params.ticketId);

    if (!ticketId || !mongoose.isValidObjectId(ticketId)) {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
      return;
    }

    const status = req.body?.status;

    if (
      typeof status !== "string" ||
      !TICKET_STATUSES.includes(status as SupportTicketStatus)
    ) {
      res.status(400).json({
        success: false,
        message: "A valid support ticket status is required.",
      });
      return;
    }

    const ticket = await SupportTicket.find()
      .where("_id")
      .equals(ticketId)
      .limit(1)
      .exec();

    const existingTicket = ticket[0];

    if (!existingTicket) {
      res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
      return;
    }

    existingTicket.status = status as SupportTicketStatus;

    await existingTicket.save();

    const updatedTicket = await SupportTicket.find()
      .where("_id")
      .equals(ticketId)
      .populate("userId", "name email")
      .lean()
      .exec();

    res.status(200).json({
      success: true,
      message: "Support ticket status updated successfully.",
      data: {
        ticket: updatedTicket[0] as TicketDocument,
      },
    });
  } catch (error) {
    next(error);
  }
};
