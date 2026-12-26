import type { RequestHandler } from "express";

import PlatformSetting from "../models/platform-setting.model.js";

const DEFAULT_PUBLIC_SETTINGS = {
  platformName: "CuraNova",
  supportEmail: "support@curanova.com",
  supportPhone: "",
  supportAddress: "",
  supportHours: "",
  healthDisclaimer:
    "CuraNova provides general health information and does not replace professional medical advice, diagnosis, or treatment. In an emergency, contact your local emergency service.",
  bookingPolicy:
    "Appointments are subject to doctor availability. Patients should arrive on time and contact support if they need to cancel or reschedule.",
};

export const getPublicPlatformSettings: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const settings = await PlatformSetting.findOne()
      .where("key")
      .equals("platform")
      .select(
        "platformName supportEmail supportPhone supportAddress supportHours healthDisclaimer bookingPolicy"
      )
      .lean()
      .exec();

    const publicSettings = settings
      ? {
          platformName: settings.platformName,
          supportEmail: settings.supportEmail,
          supportPhone: settings.supportPhone,
          supportAddress: settings.supportAddress,
          supportHours: settings.supportHours,
          healthDisclaimer: settings.healthDisclaimer,
          bookingPolicy: settings.bookingPolicy,
        }
      : DEFAULT_PUBLIC_SETTINGS;

    res.status(200).json({
      success: true,
      message: "Public platform settings retrieved successfully.",
      data: {
        settings: publicSettings,
      },
    });
  } catch (error) {
    next(error);
  }
};
