import type { RequestHandler, Response } from "express";
import mongoose from "mongoose";

import PlatformSetting from "../models/platform-setting.model.js";
import AuditLog from "../models/audit-log.model.js";

interface AdminAuthUser {
  id?: string;
  profileId?: string;
  email?: string;
  role?: string;
}

interface PlatformSettingPayload {
  platformName?: unknown;
  supportEmail?: unknown;
  supportPhone?: unknown;
  supportAddress?: unknown;
  supportHours?: unknown;
  healthDisclaimer?: unknown;
  bookingPolicy?: unknown;
}

interface ValidatedPlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  supportAddress: string;
  supportHours: string;
  healthDisclaimer: string;
  bookingPolicy: string;
}

const DEFAULT_SETTINGS = {
  key: "platform",
  platformName: "CuraNova",
  supportEmail: "support@curanova.com",
  supportPhone: "",
  supportAddress: "",
  supportHours: "Monday - Saturday, 9:00 AM - 6:00 PM",
  healthDisclaimer:
    "CuraNova provides healthcare information and appointment booking services. Information provided through the platform is not a substitute for professional medical advice, diagnosis, or treatment. In an emergency, contact your local emergency services.",
  bookingPolicy:
    "Appointment availability and cancellation are subject to the policies of the selected healthcare provider.",
};

const getAdmin = (res: Response): AdminAuthUser | undefined => {
  return res.locals.authUser as AdminAuthUser | undefined;
};

/**
 * Validate and clean string values.
 * Returns a non-null string when validation succeeds.
 */
const getCleanString = (
  value: unknown,
  fieldName: string,
  maxLength: number
): string => {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string.`);
  }

  const cleaned = value.trim();

  if (cleaned.length > maxLength) {
    throw new Error(`${fieldName} cannot exceed ${maxLength} characters.`);
  }

  return cleaned;
};

/**
 * Validate admin settings payload.
 */
const validatePayload = (
  body: PlatformSettingPayload
): ValidatedPlatformSettings => {
  const platformName = getCleanString(body.platformName, "Platform name", 100);

  const supportEmail = getCleanString(
    body.supportEmail,
    "Support email",
    254
  ).toLowerCase();

  const supportPhone = getCleanString(body.supportPhone, "Support phone", 30);

  const supportAddress = getCleanString(
    body.supportAddress,
    "Support address",
    500
  );

  const supportHours = getCleanString(body.supportHours, "Support hours", 200);

  const healthDisclaimer = getCleanString(
    body.healthDisclaimer,
    "Health disclaimer",
    2000
  );

  const bookingPolicy = getCleanString(
    body.bookingPolicy,
    "Booking policy",
    2000
  );

  if (!platformName) {
    throw new Error("Platform name is required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    throw new Error("Please provide a valid support email.");
  }

  if (!healthDisclaimer) {
    throw new Error("Health disclaimer is required.");
  }

  return {
    platformName,
    supportEmail,
    supportPhone,
    supportAddress,
    supportHours,
    healthDisclaimer,
    bookingPolicy,
  };
};

/**
 * GET /admin/settings
 */
export const getAdminSettings: RequestHandler = async (_req, res, next) => {
  try {
    let settings = await PlatformSetting.findOne()
      .where("key")
      .equals("platform")
      .lean()
      .exec();

    if (!settings) {
      const created = await PlatformSetting.create(DEFAULT_SETTINGS);
      settings = created.toObject();
    }

    res.status(200).json({
      success: true,
      message: "Platform settings retrieved successfully.",
      data: {
        settings,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /admin/settings
 */
export const updateAdminSettings: RequestHandler = async (req, res, next) => {
  try {
    const admin = getAdmin(res);

    if (!admin?.profileId || !mongoose.isValidObjectId(admin.profileId)) {
      res.status(401).json({
        success: false,
        message: "Unable to identify the authenticated administrator.",
      });
      return;
    }

    const body = req.body as PlatformSettingPayload;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({
        success: false,
        message: "A valid settings payload is required.",
      });
      return;
    }

    let validatedSettings: ValidatedPlatformSettings;

    try {
      validatedSettings = validatePayload(body);
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Invalid settings payload.",
      });
      return;
    }

    let settings = await PlatformSetting.findOne()
      .where("key")
      .equals("platform")
      .exec();

    if (!settings) {
      settings = new PlatformSetting(DEFAULT_SETTINGS);
    }

    const before = {
      platformName: settings.platformName,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      supportAddress: settings.supportAddress,
      supportHours: settings.supportHours,
      healthDisclaimer: settings.healthDisclaimer,
      bookingPolicy: settings.bookingPolicy,
    };

    settings.set({
      ...validatedSettings,
      updatedBy: new mongoose.Types.ObjectId(admin.profileId),
    });

    await settings.save();

    const after = {
      platformName: settings.platformName,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      supportAddress: settings.supportAddress,
      supportHours: settings.supportHours,
      healthDisclaimer: settings.healthDisclaimer,
      bookingPolicy: settings.bookingPolicy,
    };

    try {
      await AuditLog.create({
        actorId: new mongoose.Types.ObjectId(admin.profileId),
        actorEmail: admin.email,
        action: "platform_settings.updated",
        entityType: "platform_settings",
        entityId: String(settings._id),
        entityName: "CuraNova Platform Settings",
        before,
        after,
      });
    } catch (auditError) {
      console.error(
        "Platform settings audit log could not be created:",
        auditError
      );
    }

    res.status(200).json({
      success: true,
      message: "Platform settings updated successfully.",
      data: {
        settings: settings.toObject(),
      },
    });
  } catch (error) {
    next(error);
  }
};
