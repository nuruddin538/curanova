import type { RequestHandler } from "express";

import type { AuthenticatedUser } from "./auth.middleware.js";

export const requireAdmin: RequestHandler = (_req, res, next) => {
  const authUser = res.locals.authUser as AuthenticatedUser | undefined;

  if (!authUser?.id || authUser.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Admin access is required.",
    });
    return;
  }

  next();
};
