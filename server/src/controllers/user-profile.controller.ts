import type { RequestHandler, Response } from "express";

import User from "../models/user.model.js";
import type { AuthenticatedUser } from "../middlewares/auth.middleware.js";

import { ACCOUNT_STATUS } from "../config/constants.js";

import { updateUserProfileSchema } from "../validators/user-profile.validator.js";

// ============================================
// HELPERS
// ============================================

const getAuthUser = (res: Response): AuthenticatedUser | null => {
  return (res.locals.authUser as AuthenticatedUser | undefined) ?? null;
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({
    success: false,
    message,
  });
};

const getActiveProfile = async (authUserId: string) => {
  const user = await User.findOne({ authUserId })
    .select(
      "_id authUserId role status phoneNumber bio avatarUrl createdAt updatedAt"
    )
    .exec();

  if (!user) {
    return null;
  }

  return user;
};

const isActiveAccount = (status: string): boolean => {
  return status === ACCOUNT_STATUS.ACTIVE;
};

// ============================================
// GET MY PROFILE
// GET /api/v1/user-profile/me
// ============================================

export const getMyProfile: RequestHandler = async (_req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getActiveProfile(authUser.id);

    if (!user) {
      sendError(res, 404, "User profile not found.");
      return;
    }

    if (!isActiveAccount(user.status)) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      data: {
        profile: {
          id: user._id.toString(),
          email: authUser.email,
          role: user.role,
          status: user.status,
          phoneNumber: user.phoneNumber ?? "",
          bio: user.bio ?? "",
          avatarUrl: user.avatarUrl ?? "",
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// UPDATE MY PROFILE
// PATCH /api/v1/user-profile/me
// ============================================

export const updateMyProfile: RequestHandler = async (req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const validation = updateUserProfileSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Profile validation failed.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const user = await User.findOne({ authUserId: authUser.id }).exec();

    if (!user) {
      sendError(res, 404, "User profile not found.");
      return;
    }

    if (!isActiveAccount(user.status)) {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        authUserId: authUser.id,
        status: ACCOUNT_STATUS.ACTIVE,
      },
      {
        $set: validation.data,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .select(
        "_id authUserId role status phoneNumber bio avatarUrl createdAt updatedAt"
      )
      .exec();

    if (!updatedUser) {
      sendError(res, 404, "User profile could not be updated.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        profile: {
          id: updatedUser._id.toString(),
          email: authUser.email,
          role: updatedUser.role,
          status: updatedUser.status,
          phoneNumber: updatedUser.phoneNumber ?? "",
          bio: updatedUser.bio ?? "",
          avatarUrl: updatedUser.avatarUrl ?? "",
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
