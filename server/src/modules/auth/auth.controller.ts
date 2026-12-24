import type { RequestHandler } from "express";

import type { AuthenticatedUser } from "../../middlewares/auth.middleware.js";

/**
 * Get currently authenticated user.
 * The role comes from the backend user_profiles collection.
 */
export const getCurrentUser: RequestHandler = (_req, res) => {
  const user = res.locals.authUser as AuthenticatedUser | undefined;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Authenticated user retrieved successfully.",
    data: {
      user: {
        id: user.id,
        profileId: user.profileId,
        email: user.email,
        role: user.role,
      },
    },
  });
};
