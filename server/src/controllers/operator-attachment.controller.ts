import type { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { Types } from "mongoose";

import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";

import User from "../models/user.model.js";
import Clinic from "../models/clinic.model.js";
import Appointment from "../models/appointment.model.js";
import ConsultationNote from "../models/consultation-note.model.js";

interface AuthUser {
  id: string;
  email: string;
  role: string;
  profileId?: string;
}

interface OperatorContext {
  userId: Types.ObjectId;
  clinicIds: Types.ObjectId[];
}

interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  resource_type: string;
  bytes: number;
  format: string;
}

interface ConsultationAttachment {
  url: string;
  fileName: string;
  mimeType: string;
}

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_APPOINTMENT = 5;
const CLOUDINARY_FOLDER = "curanova/consultation-notes";

const getAuthUser = (res: Response): AuthUser | null => {
  const authUser = res.locals.authUser as AuthUser | undefined;

  if (!authUser?.id || !authUser.email || authUser.role !== "operator") {
    return null;
  }

  return authUser;
};

const getOperatorContext = async (
  res: Response
): Promise<OperatorContext | null> => {
  const authUser = getAuthUser(res);

  if (!authUser) {
    return null;
  }

  const profileFilter =
    authUser.profileId && Types.ObjectId.isValid(authUser.profileId)
      ? { _id: new Types.ObjectId(authUser.profileId) }
      : { authUserId: authUser.id };

  const user = await User.findOne({
    ...profileFilter,
    authUserId: authUser.id,
    role: "operator",
    status: "active",
  }).select("_id");

  if (!user) {
    return null;
  }

  const clinics = await Clinic.find({
    operatorIds: user._id,
    verificationStatus: "approved",
    isActive: true,
  }).select("_id");

  return {
    userId: user._id as Types.ObjectId,
    clinicIds: clinics.map((clinic) => clinic._id as Types.ObjectId),
  };
};

const getAppointmentId = (req: Request): string | null => {
  const appointmentId = req.params.appointmentId;

  if (
    typeof appointmentId !== "string" ||
    !Types.ObjectId.isValid(appointmentId)
  ) {
    return null;
  }

  return appointmentId;
};

const encodeFileToken = (publicId: string): string => {
  return Buffer.from(publicId, "utf8").toString("base64url");
};

const decodeFileToken = (token: string): string | null => {
  try {
    if (!token || token.length > 2048) {
      return null;
    }

    const publicId = Buffer.from(token, "base64url").toString("utf8");

    if (
      !publicId.startsWith(`${CLOUDINARY_FOLDER}/`) ||
      !publicId.endsWith(".pdf") ||
      publicId.includes("..")
    ) {
      return null;
    }

    return publicId;
  } catch {
    return null;
  }
};

const getAttachmentUrl = (req: Request, publicId: string): string => {
  const token = encodeFileToken(publicId);

  const forwardedProtocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim();

  const protocol = forwardedProtocol || req.protocol;
  const host = req.get("host");

  return `${protocol}://${host}/api/v1/operator-dashboard/attachments/download?file=${encodeURIComponent(
    token
  )}`;
};

const uploadToCloudinary = (
  buffer: Buffer,
  publicId: string
): Promise<CloudinaryUploadResult> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        type: "authenticated",
        public_id: publicId,
        overwrite: false,
        unique_filename: false,
        use_filename: false,
        invalidate: true,
        format: "pdf",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result) {
          reject(new Error("Cloudinary did not return an upload result."));
          return;
        }

        resolve(result as CloudinaryUploadResult);
      }
    );

    stream.end(buffer);
  });
};

const getCloudinaryPublicIdFromUrl = (attachmentUrl: string): string | null => {
  try {
    const parsedUrl = new URL(attachmentUrl);
    const token = parsedUrl.searchParams.get("file");

    return token ? decodeFileToken(token) : null;
  } catch {
    return null;
  }
};

/**
 * POST /api/v1/operator-dashboard/appointments/:appointmentId/attachments
 */
export const uploadConsultationAttachment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message: "Cloudinary storage is not configured.",
      });
      return;
    }

    const context = await getOperatorContext(res);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "You are not authorized to upload consultation files.",
      });
      return;
    }

    if (context.clinicIds.length === 0) {
      res.status(403).json({
        success: false,
        message: "You do not manage any approved clinic.",
      });
      return;
    }

    const appointmentId = getAppointmentId(req);

    if (!appointmentId) {
      res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
      return;
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      clinicId: { $in: context.clinicIds },
    }).select("_id clinicId");

    if (!appointment) {
      res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
      return;
    }

    const file = req.file;

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please select a PDF file.",
      });
      return;
    }

    const safeFileName = file.originalname.replace(/[\\/:*?"<>|]/g, "_").trim();

    if (
      !file.buffer ||
      file.size <= 0 ||
      file.size > MAX_PDF_SIZE ||
      file.mimetype !== "application/pdf" ||
      !/\.pdf$/i.test(safeFileName)
    ) {
      res.status(400).json({
        success: false,
        message: "Only PDF files up to 10 MB are allowed.",
      });
      return;
    }

    const pdfSignature = file.buffer.subarray(0, 5).toString("ascii");

    if (pdfSignature !== "%PDF-") {
      res.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF document.",
      });
      return;
    }

    const existingAttachmentsCount = await ConsultationNote.aggregate<{
      total: number;
    }>([
      {
        $match: {
          appointmentId: appointment._id,
        },
      },
      {
        $project: {
          attachmentCount: {
            $size: {
              $ifNull: ["$attachments", []],
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$attachmentCount",
          },
        },
      },
    ]);

    const attachmentCount = existingAttachmentsCount[0]?.total ?? 0;

    if (attachmentCount >= MAX_ATTACHMENTS_PER_APPOINTMENT) {
      res.status(400).json({
        success: false,
        message: "An appointment can have a maximum of 5 attachments.",
      });
      return;
    }

    const publicId = `${CLOUDINARY_FOLDER}/${appointment._id.toString()}/${randomUUID()}.pdf`;

    const uploaded = await uploadToCloudinary(file.buffer, publicId);

    const attachment: ConsultationAttachment = {
      url: getAttachmentUrl(req, uploaded.public_id),
      fileName: safeFileName,
      mimeType: "application/pdf",
    };

    res.status(201).json({
      success: true,
      message: "PDF uploaded successfully.",
      data: {
        attachment,
        size: uploaded.bytes,
      },
    });
  } catch (error) {
    console.error("Upload consultation attachment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload the PDF file.",
    });
  }
};

/**
 * GET /api/v1/operator-dashboard/attachments/download?file=...
 */
export const downloadConsultationAttachment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message: "Cloudinary storage is not configured.",
      });
      return;
    }

    const context = await getOperatorContext(res);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "You are not authorized to access this file.",
      });
      return;
    }

    if (context.clinicIds.length === 0) {
      res.status(403).json({
        success: false,
        message: "You do not manage any approved clinic.",
      });
      return;
    }

    const token = typeof req.query.file === "string" ? req.query.file : "";

    const publicId = decodeFileToken(token);

    if (!publicId) {
      res.status(400).json({
        success: false,
        message: "Invalid attachment reference.",
      });
      return;
    }

    // Extract and validate appointment ID safely.
    const publicIdParts = publicId.split("/");
    const appointmentId = publicIdParts[2];

    if (
      typeof appointmentId !== "string" ||
      !Types.ObjectId.isValid(appointmentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid attachment reference.",
      });
      return;
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      clinicId: { $in: context.clinicIds },
    }).select("_id");

    if (!appointment) {
      res.status(404).json({
        success: false,
        message: "Attachment not found or access denied.",
      });
      return;
    }

    const notes = await ConsultationNote.find({
      appointmentId: appointment._id,
    }).select("attachments");

    const attachmentExists = notes.some((note) =>
      note.attachments.some((attachment) => {
        return getCloudinaryPublicIdFromUrl(attachment.url) === publicId;
      })
    );

    if (!attachmentExists) {
      res.status(404).json({
        success: false,
        message: "Attachment not found or access denied.",
      });
      return;
    }

    const signedUrl = cloudinary.utils.private_download_url(publicId, "pdf", {
      resource_type: "raw",
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 5 * 60,
    });

    res.setHeader("Cache-Control", "private, no-store");
    res.redirect(302, signedUrl);
  } catch (error) {
    console.error("Download consultation attachment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to access the PDF file.",
    });
  }
};
