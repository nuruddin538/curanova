import type { RequestHandler } from "express";
import mongoose from "mongoose";

import AuditLog from "../models/audit-log.model.js";

const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 100;

interface AuditLogSearchCondition {
  actorName?: RegExp;
  actorEmail?: RegExp;
  action?: RegExp;
  entityName?: RegExp;
}

interface AuditLogOptionResult {
  _id: string;
}

const getRouteParam = (value: string | string[] | undefined): string | null => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  return value.trim();
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getSearchConditions = (search: string): AuditLogSearchCondition[] => {
  if (!search) {
    return [];
  }

  const regex = new RegExp(escapeRegex(search), "i");

  return [
    { actorName: regex },
    { actorEmail: regex },
    { action: regex },
    { entityName: regex },
  ];
};

/**
 * GET /admin/audit-logs
 *
 * Retrieve administrative audit logs with:
 * - Pagination
 * - Search
 * - Action filter
 * - Entity type filter
 * - Actor filter
 */
export const getAdminAuditLogs: RequestHandler = async (req, res, next) => {
  try {
    const pageValue = Number(req.query.page);
    const limitValue = Number(req.query.limit);

    const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;

    const limit =
      Number.isInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const skip = (page - 1) * limit;

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const action =
      typeof req.query.action === "string" ? req.query.action.trim() : "";

    const entityType =
      typeof req.query.entityType === "string"
        ? req.query.entityType.trim().toLowerCase()
        : "";

    const actorId =
      typeof req.query.actorId === "string" ? req.query.actorId.trim() : "";

    if (actorId && !mongoose.isValidObjectId(actorId)) {
      res.status(400).json({
        success: false,
        message: "Invalid actor ID.",
      });
      return;
    }

    const searchConditions = getSearchConditions(search);

    // Build the audit log query.
    const logsQuery = AuditLog.find();

    if (action) {
      logsQuery.where("action").equals(action);
    }

    if (entityType) {
      logsQuery.where("entityType").equals(entityType);
    }

    if (actorId) {
      logsQuery.where("actorId").equals(actorId);
    }

    if (searchConditions.length > 0) {
      logsQuery.or(searchConditions);
    }

    // Build the matching document count query.
    const countQuery = AuditLog.countDocuments();

    if (action) {
      countQuery.where("action").equals(action);
    }

    if (entityType) {
      countQuery.where("entityType").equals(entityType);
    }

    if (actorId) {
      countQuery.where("actorId").equals(actorId);
    }

    if (searchConditions.length > 0) {
      countQuery.or(searchConditions);
    }

    // Use aggregation instead of Model.distinct().
    // This avoids Mongoose 9 distinct() overload conflicts.
    const actionOptionsPromise = AuditLog.aggregate<AuditLogOptionResult>([
      {
        $match: {
          action: {
            $exists: true,
            $type: "string",
            $ne: "",
          },
        },
      },
      {
        $group: {
          _id: "$action",
        },
      },
      {
        $sort: {
          _id: 1,
        },
      },
    ]).exec();

    const entityTypeOptionsPromise = AuditLog.aggregate<AuditLogOptionResult>([
      {
        $match: {
          entityType: {
            $exists: true,
            $type: "string",
            $ne: "",
          },
        },
      },
      {
        $group: {
          _id: "$entityType",
        },
      },
      {
        $sort: {
          _id: 1,
        },
      },
    ]).exec();

    const [logs, total, actionResults, entityTypeResults] = await Promise.all([
      logsQuery.sort({ createdAt: -1 }).skip(skip).limit(limit).lean().exec(),

      countQuery.exec(),

      actionOptionsPromise,

      entityTypeOptionsPromise,
    ]);

    // Explicitly type the options to avoid implicit any.
    const actions: string[] = actionResults
      .map((item: AuditLogOptionResult) => item._id)
      .filter((value: string) => typeof value === "string");

    const entityTypes: string[] = entityTypeResults
      .map((item: AuditLogOptionResult) => item._id)
      .filter((value: string) => typeof value === "string");

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: "Audit logs retrieved successfully.",
      data: {
        logs,
        filters: {
          actions,
          entityTypes,
        },
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /admin/audit-logs/:logId
 *
 * Retrieve a single audit log with complete before/after snapshots.
 */
export const getAdminAuditLogDetails: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const logId = getRouteParam(req.params.logId);

    if (!logId || !mongoose.isValidObjectId(logId)) {
      res.status(400).json({
        success: false,
        message: "Invalid audit log ID.",
      });
      return;
    }

    const results = await AuditLog.find()
      .where("_id")
      .equals(logId)
      .limit(1)
      .lean()
      .exec();

    const log = results[0];

    if (!log) {
      res.status(404).json({
        success: false,
        message: "Audit log not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Audit log retrieved successfully.",
      data: {
        log,
      },
    });
  } catch (error) {
    next(error);
  }
};
