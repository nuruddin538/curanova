import mongoose, { Types } from "mongoose";

import Doctor from "../models/doctor.model.js";
import Clinic from "../models/clinic.model.js";
import Appointment from "../models/appointment.model.js";
import Slot from "../models/slot.model.js";
import Payment from "../models/payment.model.js";

export class OperatorDashboardError extends Error {
  constructor(message: string, public statusCode = 400) {
    super(message);
    this.name = "OperatorDashboardError";
  }
}

export async function getOperatorDoctor(userId: string) {
  if (!Types.ObjectId.isValid(userId)) {
    throw new OperatorDashboardError("Invalid authenticated user.", 401);
  }

  const doctor = await Doctor.findOne({
    userId: new Types.ObjectId(userId),
    verificationStatus: "approved",
    isAcceptingPatients: true,
  });

  if (!doctor) {
    throw new OperatorDashboardError(
      "No approved, active doctor profile is linked to this account.",
      403
    );
  }

  return doctor;
}

export async function getOperatorClinic(
  doctorId: Types.ObjectId,
  clinicId?: string
) {
  const doctor = await Doctor.findById(doctorId).select("clinicIds");

  if (!doctor || doctor.clinicIds.length === 0) {
    throw new OperatorDashboardError(
      "No clinic affiliation is configured for this doctor.",
      403
    );
  }

  let selectedClinicId: Types.ObjectId;

  if (clinicId) {
    if (!Types.ObjectId.isValid(clinicId)) {
      throw new OperatorDashboardError("Invalid clinic ID.");
    }

    selectedClinicId = new Types.ObjectId(clinicId);

    const affiliated = doctor.clinicIds.some(
      (id: Types.ObjectId) => id.toString() === clinicId
    );

    if (!affiliated) {
      throw new OperatorDashboardError(
        "This clinic is not affiliated with your doctor profile.",
        403
      );
    }
  } else {
    if (doctor.clinicIds.length !== 1) {
      throw new OperatorDashboardError(
        "A clinic selection is required because this doctor has multiple clinic affiliations."
      );
    }

    selectedClinicId = doctor.clinicIds[0] as Types.ObjectId;
  }

  const clinic = await Clinic.findOne({
    _id: selectedClinicId,
    verificationStatus: "approved",
    isActive: true,
  });

  if (!clinic) {
    throw new OperatorDashboardError(
      "The affiliated clinic is not active or approved.",
      403
    );
  }

  return clinic;
}

export async function assertOwnedSlot(
  slotId: string,
  doctorId: Types.ObjectId
) {
  if (!Types.ObjectId.isValid(slotId)) {
    throw new OperatorDashboardError("Invalid slot ID.");
  }

  const slot = await Slot.findOne({
    _id: slotId,
    doctorId,
  });

  if (!slot) {
    throw new OperatorDashboardError("Slot not found.", 404);
  }

  return slot;
}

export async function assertOwnedAppointment(
  appointmentId: string,
  doctorId: Types.ObjectId
) {
  if (!Types.ObjectId.isValid(appointmentId)) {
    throw new OperatorDashboardError("Invalid appointment ID.");
  }

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctorId,
  });

  if (!appointment) {
    throw new OperatorDashboardError("Appointment not found.", 404);
  }

  return appointment;
}

export async function getOperatorAnalytics(
  doctorId: Types.ObjectId,
  clinicId?: Types.ObjectId
) {
  const match: Record<string, unknown> = { doctorId };

  if (clinicId) {
    match.clinicId = clinicId;
  }

  const [appointmentStats, paymentStats, monthlyAppointments, doctor] =
    await Promise.all([
      Appointment.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalAppointments: { $sum: 1 },
            completedAppointments: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
            pendingAppointments: {
              $sum: {
                $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
              },
            },
            cancelledAppointments: {
              $sum: {
                $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
              },
            },
          },
        },
        { $project: { _id: 0 } },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: "paid",
            appointmentId: {
              $in: await Appointment.distinct("_id", match),
            },
          },
        },
        {
          $group: {
            _id: null,
            revenueMinor: { $sum: "$amountMinor" },
            successfulPayments: { $sum: 1 },
          },
        },
        { $project: { _id: 0 } },
      ]),
      Appointment.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              year: { $year: "$appointmentDate" },
              month: { $month: "$appointmentDate" },
            },
            appointments: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        {
          $project: {
            _id: 0,
            year: "$_id.year",
            month: "$_id.month",
            appointments: 1,
          },
        },
      ]),
      Doctor.findById(doctorId).select("averageRating totalReviews"),
    ]);

  return {
    appointments: appointmentStats[0] ?? {
      totalAppointments: 0,
      completedAppointments: 0,
      pendingAppointments: 0,
      cancelledAppointments: 0,
    },
    earnings: paymentStats[0] ?? {
      revenueMinor: 0,
      successfulPayments: 0,
    },
    monthlyAppointments,
    feedback: {
      averageRating: doctor?.averageRating ?? 0,
      totalReviews: doctor?.totalReviews ?? 0,
    },
    currency: "BDT",
  };
}
