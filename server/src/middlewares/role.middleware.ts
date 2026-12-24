import type { RequestHandler } from "express";

import { USER_ROLES, type UserRole } from "../config/constants.js";

import type { AuthenticatedUser } from "./auth.middleware.js";

export const ROLES = USER_ROLES;

/**
 * Check whether a role is a valid system role.
 */
const isUserRole = (role: string): role is UserRole => {
  return Object.values(USER_ROLES).some((allowedRole) => allowedRole === role);
};

/**
 * Restrict access to specific user roles.
 *
 * Must be used after the authenticate middleware.
 */
export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  if (allowedRoles.length === 0) {
    throw new Error(
      "Authorization middleware requires at least one allowed role."
    );
  }

  return (_req, res, next) => {
    const user = res.locals.authUser as AuthenticatedUser | undefined;

    // 1. Ensure authentication exists
    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    // 2. Validate authenticated user role
    if (!isUserRole(user.role)) {
      res.status(403).json({
        success: false,
        message: "Invalid user role.",
      });
      return;
    }

    // 3. Check role permissions
    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
      return;
    }

    next();
  };
};
