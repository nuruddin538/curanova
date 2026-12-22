import type { RequestHandler } from "express";

import { USER_ROLES, type UserRole } from "../config/constants.js";

export const ROLES = USER_ROLES;

export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (_req, res, next) => {
    const user = res.locals.authUser as
      | {
          id: string;
          email: string;
          role: string;
        }
      | undefined;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!allowedRoles.includes(user.role as UserRole)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
      return;
    }

    next();
  };
};
