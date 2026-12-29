import type { Request, RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";

import User from "../models/user.model.js";
import Appointment, {
  type IAppointment,
  type AppointmentDocument,
} from "../models/appointment.model.js";
import Slot, { SLOT_STATUS } from "../models/slot.model.js";
import Payment, { type IPayment } from "../models/payment.model.js";
import {
  USER_ROLES,
  ACCOUNT_STATUS,
  APPOINTMENT_STATUS,
} from "../config/constants.js";

// ============================================
// Types
// ============================================

interface AuthenticatedUser {
  id: string;
  profileId?: string;
  email: string;
  role: string;
}

interface ActivePatient {
  _id: Types.ObjectId;
  name: string;
  email: string;
}

type ActivePatientResult =
  | {
      success: true;
      patient: ActivePatient;
    }
  | {
      success: false;
      status: 401 | 403 | 404;
      error: string;
    };

interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

interface PopulatedDoctorUser {
  name?: string;
  image?: string | null;
}

interface PopulatedDoctor {
  _id: Types.ObjectId;
  userId?: PopulatedDoctorUser | null;
  professionalTitle?: string;
  departmentIds?: unknown[];
  averageRating?: number;
}

interface PopulatedSlot {
  date: Date;
  startTime: string;
  endTime: string;
  consultationMode?: string;
}

interface AppointmentListItem {
  _id: Types.ObjectId;
  bookingReference: string;
  appointmentDate: Date;
  status: string;
  paymentStatus: string;
  consultationMode: string;
  consultationFee: number;
  currency: string;
  doctorId?: PopulatedDoctor | null;
  slotId?: PopulatedSlot | null;
  createdAt: Date;
}

interface PopulatedPaymentAppointment {
  _id: Types.ObjectId;
  bookingReference: string;
  appointmentDate: Date;
  consultationFee: number;
  consultationMode: string;
}

interface PaymentListItem {
  _id: Types.ObjectId;
  tranId: string;
  provider: string;
  amountMinor: number;
  currency: string;
  status: string;
  receiptNumber?: string | null;
  paidAt?: Date | null;
  createdAt: Date;
  appointmentId?: PopulatedPaymentAppointment | null;
}

interface ReceiptDoctorUser {
  name?: string;
}

interface ReceiptDoctor {
  professionalTitle?: string;
  userId?: ReceiptDoctorUser | null;
}

interface PopulatedReceiptAppointment {
  _id: Types.ObjectId;
  bookingReference: string;
  appointmentDate: Date;
  consultationMode: string;
  consultationFee: number;
  doctorId?: ReceiptDoctor | null;
}

interface PaymentReceipt {
  _id: Types.ObjectId;
  tranId: string;
  provider: string;
  amountMinor: number;
  currency: string;
  status: string;
  receiptNumber?: string | null;
  paidAt?: Date | null;
  createdAt: Date;
  appointmentId?: PopulatedReceiptAppointment | Types.ObjectId | null;
}

// ============================================
// Helpers
// ============================================

/**
 * Authentication middleware attaches the authenticated
 * user to res.locals.authUser.
 */
const getAuthUser = (res: Response): AuthenticatedUser | undefined => {
  return res.locals.authUser as AuthenticatedUser | undefined;
};

const sendError = (
  res: Response,
  statusCode: number,
  message: string
): void => {
  res.status(statusCode).json({
    success: false,
    message,
  });
};

const getRouteParam = (value: string | string[] | undefined): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  return normalized.length > 0 ? normalized : null;
};

const getActivePatient = async (
  res: Response
): Promise<ActivePatientResult> => {
  const authUser = getAuthUser(res);

  if (!authUser) {
    return {
      success: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  if (authUser.role !== USER_ROLES.PATIENT) {
    return {
      success: false,
      status: 403,
      error: "Only patients can access this resource.",
    };
  }

  const patient = await User.findOne({
    authUserId: authUser.id,
    role: USER_ROLES.PATIENT,
    status: ACCOUNT_STATUS.ACTIVE,
  }).exec();

  if (!patient) {
    return {
      success: false,
      status: 404,
      error: "Active patient profile not found.",
    };
  }

  return {
    success: true,
    patient: {
      _id: patient._id,
      name: patient.name?.trim() || "Patient",
      email: patient.email?.trim() || authUser.email,
    },
  };
};

const getPagination = (req: Request): Pagination => {
  const pageValue = Number(req.query.page);
  const limitValue = Number(req.query.limit);

  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  const limit =
    Number.isSafeInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 50)
      : 10;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const isPopulatedReceiptAppointment = (
  value: PaymentReceipt["appointmentId"]
): value is PopulatedReceiptAppointment => {
  return (
    typeof value === "object" &&
    value !== null &&
    "_id" in value &&
    "bookingReference" in value
  );
};

// ============================================
// 1. Get Patient Appointments
// ============================================

export const getMyAppointments: RequestHandler = async (req, res, next) => {
  try {
    const patientResult = await getActivePatient(res);

    if (!patientResult.success) {
      sendError(res, patientResult.status, patientResult.error);
      return;
    }

    const patientId = patientResult.patient._id;
    const { page, limit, skip } = getPagination(req);

    const filter = {
      patientId,
    };

    const [appointmentsResult, total] = await Promise.all([
      Appointment.find(filter)
        .populate({
          path: "doctorId",
          select: "professionalTitle departmentIds averageRating userId",
          populate: {
            path: "userId",
            select: "name image",
          },
        })
        .populate({
          path: "slotId",
          select: "date startTime endTime consultationMode",
        })
        .sort({
          appointmentDate: -1,
          createdAt: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),

      Appointment.countDocuments(filter).exec(),
    ]);

    const appointments = appointmentsResult as unknown as AppointmentListItem[];

    const safeAppointments = appointments.map((appointment) => {
      const doctor = appointment.doctorId;
      const doctorUser = doctor?.userId;
      const slot = appointment.slotId;

      return {
        id: appointment._id.toString(),

        bookingReference: appointment.bookingReference,
        appointmentDate: appointment.appointmentDate,
        status: appointment.status,
        paymentStatus: appointment.paymentStatus,
        consultationMode: appointment.consultationMode,
        consultationFee: appointment.consultationFee,
        currency: appointment.currency,

        doctor: doctor
          ? {
              id: doctor._id.toString(),
              name: doctorUser?.name ?? "Doctor",
              image: doctorUser?.image ?? null,
              professionalTitle: doctor.professionalTitle ?? "",
              departmentIds: doctor.departmentIds ?? [],
              averageRating: doctor.averageRating ?? 0,
            }
          : null,

        slot: slot
          ? {
              date: slot.date,
              startTime: slot.startTime,
              endTime: slot.endTime,
            }
          : null,

        createdAt: appointment.createdAt,
      };
    });

    res.status(200).json({
      success: true,
      message: "Your appointments retrieved successfully.",
      data: safeAppointments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 2. Cancel Pending Appointment
// ============================================

export const cancelMyAppointment: RequestHandler = async (req, res, next) => {
  let session: mongoose.ClientSession | undefined;

  try {
    // Step 1: Verify active patient.
    const patientResult = await getActivePatient(res);

    if (!patientResult.success) {
      sendError(res, patientResult.status, patientResult.error);
      return;
    }

    const patientId = patientResult.patient._id;

    // Step 2: Validate appointment ID.
    const rawAppointmentId = getRouteParam(req.params.appointmentId);

    if (!rawAppointmentId || !Types.ObjectId.isValid(rawAppointmentId)) {
      sendError(res, 400, "Invalid appointment ID.");
      return;
    }

    const appointmentId = new Types.ObjectId(rawAppointmentId);

    // Step 3: Start MongoDB transaction.
    session = await mongoose.startSession();

    const transactionSession = session;

    const cancelledAppointment = await transactionSession.withTransaction(
      async (): Promise<AppointmentDocument> => {
        // Find appointment belonging to this patient.
        const appointment = await Appointment.findOne({
          _id: appointmentId,
          patientId,
        })
          .session(transactionSession)
          .exec();

        if (!appointment) {
          throw new Error("APPOINTMENT_NOT_FOUND");
        }

        if (appointment.status !== APPOINTMENT_STATUS.PENDING) {
          throw new Error(`APPOINTMENT_NOT_PENDING:${appointment.status}`);
        }

        // Atomically cancel only a pending appointment.
        const updatedAppointment = await Appointment.findOneAndUpdate(
          {
            _id: appointmentId,
            patientId,
            status: APPOINTMENT_STATUS.PENDING,
          },
          {
            $set: {
              status: APPOINTMENT_STATUS.CANCELLED,
              cancellationReason: "Cancelled by patient",
              cancelledBy: patientId,
              cancelledAt: new Date(),
            },
          },
          {
            returnDocument: "after",
            runValidators: true,
            session: transactionSession,
          }
        ).exec();

        if (!updatedAppointment) {
          throw new Error("APPOINTMENT_UPDATE_FAILED");
        }

        // Release the exact slot associated with the appointment.
        const slotUpdate = await Slot.updateOne(
          {
            _id: appointment.slotId,
            status: SLOT_STATUS.BOOKED,
            appointmentId: appointment._id,
          },
          {
            $set: {
              status: SLOT_STATUS.AVAILABLE,
            },
            $unset: {
              appointmentId: 1,
            },
          },
          {
            runValidators: true,
            session: transactionSession,
          }
        ).exec();

        if (slotUpdate.matchedCount !== 1) {
          throw new Error("SLOT_RELEASE_FAILED");
        }

        return updatedAppointment;
      }
    );

    if (!cancelledAppointment) {
      throw new Error("APPOINTMENT_CANCELLATION_FAILED");
    }

    // Step 4: Send successful response.
    res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully.",
      data: {
        id: cancelledAppointment._id.toString(),
        bookingReference: cancelledAppointment.bookingReference,
        status: cancelledAppointment.status,
        cancelledAt: cancelledAppointment.cancelledAt,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "APPOINTMENT_NOT_FOUND") {
        sendError(res, 404, "Appointment not found.");
        return;
      }

      if (error.message.startsWith("APPOINTMENT_NOT_PENDING:")) {
        sendError(res, 409, "Only pending appointments can be cancelled.");
        return;
      }

      if (error.message === "APPOINTMENT_UPDATE_FAILED") {
        sendError(res, 409, "Appointment could not be updated.");
        return;
      }

      if (error.message === "SLOT_RELEASE_FAILED") {
        sendError(
          res,
          409,
          "Appointment cancellation failed because its slot could not be released."
        );
        return;
      }

      if (error.message === "APPOINTMENT_CANCELLATION_FAILED") {
        sendError(res, 500, "Appointment cancellation could not be completed.");
        return;
      }
    }

    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ============================================
// 3. Get Patient Payment History
// ============================================

export const getMyPayments: RequestHandler = async (req, res, next) => {
  try {
    const patientResult = await getActivePatient(res);

    if (!patientResult.success) {
      sendError(res, patientResult.status, patientResult.error);
      return;
    }

    const patientId = patientResult.patient._id;
    const { page, limit, skip } = getPagination(req);

    const filter = {
      patientId,
    };

    const [paymentsResult, total] = await Promise.all([
      Payment.find(filter)
        .populate({
          path: "appointmentId",
          select:
            "bookingReference appointmentDate consultationFee consultationMode",
        })
        .sort({
          createdAt: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),

      Payment.countDocuments(filter).exec(),
    ]);

    const payments = paymentsResult as unknown as PaymentListItem[];

    const safePayments = payments.map((payment) => ({
      id: payment._id.toString(),

      transactionId: payment.tranId,
      provider: payment.provider,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      status: payment.status,

      receiptNumber: payment.receiptNumber ?? null,
      paidAt: payment.paidAt ?? null,
      createdAt: payment.createdAt,

      appointment: payment.appointmentId
        ? {
            id: payment.appointmentId._id.toString(),
            bookingReference: payment.appointmentId.bookingReference,
            appointmentDate: payment.appointmentId.appointmentDate,
            consultationMode: payment.appointmentId.consultationMode,
          }
        : null,
    }));

    res.status(200).json({
      success: true,
      message: "Your payment history retrieved successfully.",
      data: safePayments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 4. Get Payment Receipt
// ============================================

export const getMyPaymentReceipt: RequestHandler = async (req, res, next) => {
  try {
    const patientResult = await getActivePatient(res);

    if (!patientResult.success) {
      sendError(res, patientResult.status, patientResult.error);
      return;
    }

    const patientId = patientResult.patient._id;

    const rawPaymentId = getRouteParam(req.params.paymentId);

    if (!rawPaymentId || !Types.ObjectId.isValid(rawPaymentId)) {
      sendError(res, 400, "Invalid payment ID.");
      return;
    }

    const paymentId = new Types.ObjectId(rawPaymentId);

    const paymentFilter = {
      _id: paymentId,
      patientId,
      status: "paid" as const,
    };

    const paymentResult = await Payment.findOne(paymentFilter)
      .populate({
        path: "appointmentId",
        select:
          "bookingReference appointmentDate consultationFee consultationMode doctorId",
        populate: {
          path: "doctorId",
          select: "professionalTitle userId",
          populate: {
            path: "userId",
            select: "name",
          },
        },
      })
      .lean()
      .exec();

    if (!paymentResult) {
      sendError(res, 404, "Paid receipt not found.");
      return;
    }

    const receipt = paymentResult as unknown as PaymentReceipt;

    const appointment = isPopulatedReceiptAppointment(receipt.appointmentId)
      ? receipt.appointmentId
      : null;

    const doctor = appointment?.doctorId;
    const doctorUser = doctor?.userId;

    res.status(200).json({
      success: true,
      message: "Payment receipt retrieved successfully.",
      data: {
        receiptNumber: receipt.receiptNumber ?? receipt.tranId,

        transactionId: receipt.tranId,
        provider: receipt.provider,
        amountMinor: receipt.amountMinor,
        currency: receipt.currency,
        status: receipt.status,
        paidAt: receipt.paidAt ?? null,
        createdAt: receipt.createdAt,

        patient: {
          name: patientResult.patient.name,
          email: patientResult.patient.email,
        },

        appointment: appointment
          ? {
              bookingReference: appointment.bookingReference,
              appointmentDate: appointment.appointmentDate,
              consultationMode: appointment.consultationMode,
              consultationFee: appointment.consultationFee,
              doctorName: doctorUser?.name ?? "Doctor",
              doctorTitle: doctor?.professionalTitle ?? "",
            }
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
};
