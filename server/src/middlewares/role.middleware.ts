import type { RequestHandler } from "express";

const ROLES = {
  ADMIN: "admin",
  OPERATOR: "operator",
  DOCTOR: "doctor",
  PATIENT: "patient",
} as const;

type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (_req, res, next) => {
    const user = res.locals.authUser as
      | { id: string; email: string; role: string }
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

export { ROLES };
