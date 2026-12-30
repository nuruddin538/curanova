import type { RequestHandler } from "express";
import mongoose from "mongoose";

import AuditLog from "../models/audit-log.model.js";
import type { AuthenticatedUser } from "./auth.middleware.js";

const ALREADY_AUDITED_RESOURCES = new Set([
  "users",
  "appointments",
  "settings",
]);

const getAdminRouteParts = (url: string): string[] => {
  const pathname = url.split("?")[0] ?? "";

  return pathname.split("/").filter(Boolean);
};

/**
 * Records successful admin-side create/update/delete operations.
 * Request bodies are deliberately not stored to protect sensitive data.
 */
export const auditAdminMutations: RequestHandler = (req, res, next) => {
  const method = req.method.toUpperCase();

  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    next();
    return;
  }

  const parts = getAdminRouteParts(req.originalUrl);
  const adminIndex = parts.indexOf("admin");

  const resource = adminIndex >= 0 ? parts[adminIndex + 1] : undefined;

  if (!resource || ALREADY_AUDITED_RESOURCES.has(resource)) {
    next();
    return;
  }

  const actor = res.locals.authUser as AuthenticatedUser | undefined;

  if (!actor?.profileId) {
    next();
    return;
  }

  res.once("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 300) {
      return;
    }

    const lastPart = parts[parts.length - 1];

    const entityId =
      lastPart && mongoose.isValidObjectId(lastPart)
        ? new mongoose.Types.ObjectId(lastPart)
        : undefined;

    const action = `ADMIN_${resource
      .replace(/[^a-zA-Z0-9]/g, "_")
      .toUpperCase()}_${method}`;

    const entityType = resource.replace(/s$/, "").toLowerCase();

    void AuditLog.create({
      actorId: new mongoose.Types.ObjectId(actor.profileId),
      actorEmail: actor.email,
      action,
      entityType,

      ...(entityId ? { entityId } : {}),

      entityName: `Admin ${entityType} ${method.toLowerCase()}`,

      after: {
        method,
        route: `/${parts.slice(adminIndex).join("/")}`,
        statusCode: res.statusCode,
      },

      createdAt: new Date(),
    }).catch((error: unknown) => {
      console.error("Admin mutation audit log could not be created:", error);
    });
  });

  next();
};
