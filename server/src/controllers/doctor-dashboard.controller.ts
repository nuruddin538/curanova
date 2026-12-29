import type { RequestHandler } from "express";
import { Types } from "mongoose";

import Appointment, {
  APPOINTMENT_STATUS,
} from "../models/appointment.model.js";
import Doctor from "../models/doctor.model.js";
import Slot from "../models/slot.model.js";
import User from "../models/user.model.js";
import { USER_ROLES } from "../config/constants.js";
import type { AuthenticatedUser } from "../middlewares/auth.middleware.js";

interface AppointmentRecord {
  _id: Types.ObjectId;
  bookingReference: string;
  patientId: Types.ObjectId;
  appointmentDate: Date;
  consultationMode: string;
  consultationFee: number;
  currency: string;
  status: string;
  paymentStatus: string;
  slotId: Types.ObjectId;
  symptoms?: string;
}

interface PatientRecord {
  _id: Types.ObjectId;
  name?: string;
  email?: string;
  avatarUrl?: string;
}

interface SlotRecord {
  _id: Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
}

const getDhakaDayRange = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  const date = `${part("year")}-${part("month")}-${part("day")}`;
  const start = new Date(`${date}T00:00:00+06:00`);
  const end = new Date(start.getTime() + 86400000);

  return { start, end };
};

const getTimeLabel = (value: string) => {
  const [hourText, minute] = value.split(":");
  const hour = Number(hourText);

  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !minute) {
    return value;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${String(displayHour).padStart(2, "0")}:${minute} ${suffix}`;
};

export const getDoctorDashboardOverview: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const authUser = res.locals.authUser as AuthenticatedUser | undefined;

    if (!authUser?.profileId || authUser.role !== USER_ROLES.DOCTOR) {
      res.status(403).json({
        success: false,
        message: "Doctor access is required.",
      });
      return;
    }

    if (!Types.ObjectId.isValid(authUser.profileId)) {
      res.status(401).json({
        success: false,
        message: "Invalid doctor profile.",
      });
      return;
    }

    const doctor = await Doctor.findOne({
      userId: new Types.ObjectId(authUser.profileId),
    })
      .select("_id verificationStatus professionalTitle")
      .lean()
      .exec();

    if (!doctor) {
      res.status(404).json({
        success: false,
        message: "Your approved doctor profile could not be found.",
      });
      return;
    }

    if (doctor.verificationStatus !== "approved") {
      res.status(403).json({
        success: false,
        message: "Your doctor profile is not approved yet.",
      });
      return;
    }

    const doctorId = doctor._id;
    const { start, end } = getDhakaDayRange();
    const now = new Date();

    const [
      totalAppointments,
      todayAppointments,
      completedAppointments,
      patientIds,
      upcomingRecords,
    ] = await Promise.all([
      Appointment.countDocuments({ doctorId }).exec(),

      Appointment.countDocuments({
        doctorId,
        appointmentDate: { $gte: start, $lt: end },
      }).exec(),

      Appointment.countDocuments({
        doctorId,
        status: APPOINTMENT_STATUS.COMPLETED,
      }).exec(),

      Appointment.distinct("patientId", { doctorId }),

      Appointment.find({
        doctorId,
        appointmentDate: { $gte: now },
        status: {
          $nin: [APPOINTMENT_STATUS.CANCELLED, "rejected", "no-show"],
        },
      })
        .sort({ appointmentDate: 1 })
        .limit(8)
        .select(
          "_id bookingReference patientId appointmentDate consultationMode consultationFee currency status paymentStatus slotId symptoms"
        )
        .lean()
        .exec(),
    ]);

    const appointments = upcomingRecords as unknown as AppointmentRecord[];

    const patientObjectIds = [
      ...new Map(
        appointments.map((item) => [item.patientId.toString(), item.patientId])
      ).values(),
    ];

    const slotObjectIds = [
      ...new Map(
        appointments.map((item) => [item.slotId.toString(), item.slotId])
      ).values(),
    ];

    const [patients, slots] = await Promise.all([
      patientObjectIds.length
        ? User.find({ _id: { $in: patientObjectIds } })
            .select("name email avatarUrl")
            .lean()
            .exec()
        : Promise.resolve([] as PatientRecord[]),

      slotObjectIds.length
        ? Slot.find({ _id: { $in: slotObjectIds } })
            .select("date startTime endTime")
            .lean()
            .exec()
        : Promise.resolve([] as SlotRecord[]),
    ]);

    const patientMap = new Map(
      (patients as PatientRecord[]).map((patient) => [
        patient._id.toString(),
        patient,
      ])
    );

    const slotMap = new Map(
      (slots as SlotRecord[]).map((slot) => [slot._id.toString(), slot])
    );

    const safeAppointments = appointments.map((appointment) => {
      const patient = patientMap.get(appointment.patientId.toString());
      const slot = slotMap.get(appointment.slotId.toString());

      return {
        id: appointment._id.toString(),
        bookingReference: appointment.bookingReference,
        appointmentDate: appointment.appointmentDate,
        status: appointment.status,
        paymentStatus: appointment.paymentStatus,
        consultationMode: appointment.consultationMode,
        consultationFee: appointment.consultationFee,
        currency: appointment.currency,
        symptoms: appointment.symptoms ?? null,

        patient: patient
          ? {
              id: patient._id.toString(),
              name: patient.name?.trim() || "Patient",
              email: patient.email ?? null,
              avatarUrl: patient.avatarUrl ?? null,
            }
          : null,

        slot: slot
          ? {
              date: slot.date,
              startTime: slot.startTime,
              endTime: slot.endTime,
              startTimeLabel: getTimeLabel(slot.startTime),
              endTimeLabel: getTimeLabel(slot.endTime),
            }
          : null,
      };
    });

    res.status(200).json({
      success: true,
      message: "Doctor dashboard overview retrieved successfully.",

      data: {
        doctor: {
          id: doctorId.toString(),
          professionalTitle: doctor.professionalTitle,
        },

        stats: {
          totalAppointments,
          todayAppointments,
          completedAppointments,
          totalPatients: patientIds.length,
        },

        appointments: safeAppointments,
      },
    });
  } catch (error) {
    next(error);
  }
};
