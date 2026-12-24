import type { RequestHandler, Response } from "express";

import User from "../models/user.model.js";
import { env } from "../config/env.js";
import type { AuthenticatedUser } from "../middlewares/auth.middleware.js";
import { updateUserProfileSchema } from "../validators/user-profile.validator.js";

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
  const user = await User.findOne({ authUserId }).exec();

  if (!user || user.status !== "active") {
    return null;
  }

  return user;
};

export const getMyProfile: RequestHandler = async (_req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const profile = await getActiveProfile(authUser.id);

    if (!profile) {
      sendError(res, 404, "Active user profile not found.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      data: {
        id: profile._id.toString(),
        authUserId: profile.authUserId,
        email: authUser.email,
        role: profile.role,
        status: profile.status,
        phoneNumber: profile.phoneNumber ?? "",
        bio: profile.bio ?? "",
        avatarUrl: profile.avatarUrl ?? "",
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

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

    const profile = await getActiveProfile(authUser.id);

    if (!profile) {
      sendError(res, 404, "Active user profile not found.");
      return;
    }

    const updates = validation.data;

    if (updates.phoneNumber !== undefined) {
      profile.phoneNumber = updates.phoneNumber;
    }

    if (updates.bio !== undefined) {
      profile.bio = updates.bio;
    }

    if (updates.avatarUrl !== undefined) {
      profile.avatarUrl = updates.avatarUrl;
    }

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        id: profile._id.toString(),
        email: authUser.email,
        role: profile.role,
        phoneNumber: profile.phoneNumber ?? "",
        bio: profile.bio ?? "",
        avatarUrl: profile.avatarUrl ?? "",
        updatedAt: profile.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadProfileAvatar: RequestHandler = async (req, res, next) => {
  try {
    const authUser = getAuthUser(res);

    if (!authUser) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const profile = await getActiveProfile(authUser.id);

    if (!profile) {
      sendError(res, 404, "Active user profile not found.");
      return;
    }

    if (!env.IMGBB_API_KEY) {
      sendError(res, 503, "Avatar upload service is not configured.");
      return;
    }

    const { image, mimeType } = req.body as {
      image?: unknown;
      mimeType?: unknown;
    };

    if (typeof image !== "string" || typeof mimeType !== "string") {
      sendError(res, 400, "A valid image is required.");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      sendError(res, 400, "Only JPEG, PNG, and WebP images are supported.");
      return;
    }

    const base64Pattern =
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

    if (!base64Pattern.test(image)) {
      sendError(res, 400, "The uploaded image data is invalid.");
      return;
    }

    const estimatedSize = Math.ceil((image.length * 3) / 4);

    if (estimatedSize > 5 * 1024 * 1024) {
      sendError(res, 413, "Image size must not exceed 5 MB.");
      return;
    }

    const formData = new URLSearchParams();
    formData.set("image", image);

    const uploadResponse = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(
        env.IMGBB_API_KEY
      )}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
        signal: AbortSignal.timeout(30000),
      }
    );

    const uploadResult = (await uploadResponse.json()) as {
      success?: boolean;
      data?: {
        url?: string;
        display_url?: string;
      };
      error?: {
        message?: string;
      };
    };

    if (
      !uploadResponse.ok ||
      !uploadResult.success ||
      !uploadResult.data?.url
    ) {
      sendError(
        res,
        502,
        uploadResult.error?.message || "Image upload failed. Please try again."
      );
      return;
    }

    profile.avatarUrl = uploadResult.data.display_url || uploadResult.data.url;

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully.",
      data: {
        avatarUrl: profile.avatarUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};
