import type { RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";

import Appointment, {
  APPOINTMENT_STATUS,
  type AppointmentStatus,
} from "../models/appointment.model.js";

interface AuthUser {
  id: string;
  profileId: string;
  email: string;
  role: string;
}

const VALID_STATUSES = Object.values(APPOINTMENT_STATUS) as AppointmentStatus[];

const VALID_PAYMENT_STATUSES = [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
] as const;

const STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["in-progress", "completed", "cancelled", "no-show"],
  "in-progress": ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  rejected: [],
  "no-show": [],
};

const getRouteParam = (
  value: string | string[] | undefined
): string | undefined => {
  return Array.isArray(value) ? value[0] : value;
};

const getAdmin = (res: Response): AuthUser | null => {
  const authUser = res.locals.authUser as AuthUser | undefined;

  if (!authUser?.id || !authUser.profileId || authUser.role !== "admin") {
    return null;
  }

  return authUser;
};

const sendServerError = (res: Response, error: unknown): void => {
  res.status(500).json({
    success: false,
    message: "Something went wrong while processing the appointment.",
    error:
      process.env.NODE_ENV === "development"
        ? error instanceof Error
          ? error.message
          : "Unknown error"
        : undefined,
  });
};

// ============================================
// GET ADMIN APPOINTMENTS
// GET /admin/appointments
// ============================================

export const getAdminAppointments: RequestHandler = async (req, res) => {
  try {
    if (!getAdmin(res)) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const status = typeof req.query.status === "string" ? req.query.status : "";

    const paymentStatus =
      typeof req.query.paymentStatus === "string"
        ? req.query.paymentStatus
        : "";

    const consultationMode =
      typeof req.query.consultationMode === "string"
        ? req.query.consultationMode
        : "";

    const filter: Record<string, unknown> = {};

    if (status && status !== "all") {
      if (!VALID_STATUSES.includes(status as AppointmentStatus)) {
        res.status(400).json({
          success: false,
          message: "Invalid appointment status.",
        });
        return;
      }

      filter.status = status;
    }

    if (paymentStatus && paymentStatus !== "all") {
      if (
        !VALID_PAYMENT_STATUSES.includes(
          paymentStatus as (typeof VALID_PAYMENT_STATUSES)[number]
        )
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid payment status.",
        });
        return;
      }

      filter.paymentStatus = paymentStatus;
    }

    if (consultationMode && consultationMode !== "all") {
      if (!["online", "in-person"].includes(consultationMode)) {
        res.status(400).json({
          success: false,
          message: "Invalid consultation mode.",
        });
        return;
      }

      filter.consultationMode = consultationMode;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const searchRegex = new RegExp(escapedSearch, "i");

      filter.$or = [
        { bookingReference: searchRegex },
        { transactionId: searchRegex },
      ];
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "patientId",
          select: "name email phoneNumber",
        })
        .populate({
          path: "doctorId",
          select: "professionalTitle experienceYears userId",
          populate: {
            path: "userId",
            select: "name email",
          },
        })
        .lean(),

      Appointment.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: appointments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// ============================================
// GET ADMIN APPOINTMENT DETAILS
// GET /admin/appointments/:appointmentId
// ============================================

export const getAdminAppointmentDetails: RequestHandler = async (req, res) => {
  try {
    if (!getAdmin(res)) {
      res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
      return;
    }

    const appointmentId = getRouteParam(req.params.appointmentId);

    if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
      res.status(400).json({
        success: false,
        message: "A valid appointment ID is required.",
      });
      return;
    }

    const appointment = await Appointment.findById(appointmentId)
      .populate({
        path: "patientId",
        select: "name email phoneNumber avatarUrl",
      })
      .populate({
        path: "doctorId",
        select:
          "professionalTitle qualifications licenseNumber experienceYears consultationFees consultationModes userId",
        populate: {
          path: "userId",
          select: "name email phoneNumber",
        },
      })
      .populate({
        path: "clinicId",
      })
      .populate({
        path: "paymentId",
      })
      .lean();

    if (!appointment) {
      res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// ============================================
// UPDATE APPOINTMENT STATUS
// PATCH /admin/appointments/:appointmentId/status
// ============================================

export const updateAdminAppointmentStatus: RequestHandler = async (
  req,
  res
) => {
  const admin = getAdmin(res);

  if (!admin) {
    res.status(403).json({
      success: false,
      message: "Admin access is required.",
    });
    return;
  }

  const appointmentId = getRouteParam(req.params.appointmentId);

  if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
    res.status(400).json({
      success: false,
      message: "A valid appointment ID is required.",
    });
    return;
  }

  const { status, reason } = req.body as {
    status?: unknown;
    reason?: unknown;
  };

  if (
    typeof status !== "string" ||
    !VALID_STATUSES.includes(status as AppointmentStatus)
  ) {
    res.status(400).json({
      success: false,
      message: "A valid appointment status is required.",
    });
    return;
  }

  const nextStatus = status as AppointmentStatus;

  const normalizedReason = typeof reason === "string" ? reason.trim() : "";

  if (
    (nextStatus === APPOINTMENT_STATUS.CANCELLED ||
      nextStatus === APPOINTMENT_STATUS.REJECTED) &&
    !normalizedReason
  ) {
    res.status(400).json({
      success: false,
      message: "A reason is required for cancellation or rejection.",
    });
    return;
  }

  if (normalizedReason.length > 1000) {
    res.status(400).json({
      success: false,
      message: "The reason cannot exceed 1000 characters.",
    });
    return;
  }

  const session = await mongoose.startSession();

  try {
    let updatedAppointment: unknown = null;

    await session.withTransaction(async () => {
      const appointment = await Appointment.findById(appointmentId).session(
        session
      );

      if (!appointment) {
        throw new Error("APPOINTMENT_NOT_FOUND");
      }

      const currentStatus = appointment.status;

      if (currentStatus === nextStatus) {
        updatedAppointment = appointment.toObject();
        return;
      }

      if (!STATUS_TRANSITIONS[currentStatus].includes(nextStatus)) {
        throw new Error("INVALID_STATUS_TRANSITION");
      }

      const now = new Date();

      appointment.status = nextStatus;

      if (nextStatus === APPOINTMENT_STATUS.CONFIRMED) {
        appointment.confirmedAt = now;
      }

      if (nextStatus === APPOINTMENT_STATUS.IN_PROGRESS) {
        appointment.startedAt = now;
      }

      if (nextStatus === APPOINTMENT_STATUS.COMPLETED) {
        appointment.completedAt = now;
      }

      if (
        nextStatus === APPOINTMENT_STATUS.CANCELLED ||
        nextStatus === APPOINTMENT_STATUS.REJECTED
      ) {
        appointment.cancellationReason = normalizedReason;
        appointment.cancelledBy = new Types.ObjectId(admin.profileId);
        appointment.cancelledAt = now;
      }

      await appointment.save({ session });

      await mongoose.connection.collection("audit_logs").insertOne(
        {
          action: "APPOINTMENT_STATUS_UPDATED",
          actorId: new Types.ObjectId(admin.profileId),
          actorEmail: admin.email,
          // Keep the canonical fields consumed by the Audit Logs page.
          entityType: "appointment",
          entityId: appointment._id,
          entityName: appointment.bookingReference,
          before: { status: currentStatus },
          after: { status: nextStatus },
          reason: normalizedReason || undefined,
          // Retain legacy fields for compatibility with older audit consumers.
          targetType: "appointment",
          targetId: appointment._id,
          metadata: {
            bookingReference: appointment.bookingReference,
            previousStatus: currentStatus,
            newStatus: nextStatus,
            reason: normalizedReason || null,
          },
          createdAt: now,
        },
        { session }
      );

      // Mongoose-এর inferred document type সরাসরি রাখা হচ্ছে।
      // Record<string, unknown> cast করার প্রয়োজন নেই।
      updatedAppointment = appointment.toObject();
    });

    if (!updatedAppointment) {
      res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Appointment status updated successfully.",
      data: updatedAppointment,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "APPOINTMENT_NOT_FOUND") {
        res.status(404).json({
          success: false,
          message: "Appointment not found.",
        });
        return;
      }

      if (error.message === "INVALID_STATUS_TRANSITION") {
        res.status(409).json({
          success: false,
          message:
            "This appointment cannot be moved from its current status to the selected status.",
        });
        return;
      }
    }

    sendServerError(res, error);
  } finally {
    await session.endSession();
  }
};
