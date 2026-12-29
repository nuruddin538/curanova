import type { Request, Response } from "express";
import { Types } from "mongoose";
import { ZodError } from "zod";

import User from "../models/user.model.js";
import Doctor from "../models/doctor.model.js";
import Clinic from "../models/clinic.model.js";
import Slot from "../models/slot.model.js";
import Appointment from "../models/appointment.model.js";
import Payment from "../models/payment.model.js";
import Attendance from "../models/attendance.model.js";
import Prescription from "../models/prescription.model.js";
import ConsultationNote from "../models/consultation-note.model.js";

import {
  createOperatorSlotSchema,
  updateOperatorSlotSchema,
  queueQuerySchema,
  updateAppointmentProgressSchema,
  attendanceSchema,
  createPrescriptionSchema,
  createConsultationNoteSchema,
} from "../validators/operator-dashboard.validator.js";

type OperatorContext = {
  user: any;
  clinics: any[];
  clinicIds: Types.ObjectId[];
};

const routeParam = (req: Request, key: string): string | undefined => {
  const value = req.params[key];

  return typeof value === "string"
    ? value
    : Array.isArray(value)
    ? value[0]
    : undefined;
};

const queryString = (req: Request, key: string): string | undefined =>
  typeof req.query[key] === "string" ? (req.query[key] as string) : undefined;

const dayRange = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
};

async function getOperatorContext(res: Response): Promise<OperatorContext> {
  const auth = res.locals.authUser as
    | {
        id?: string;
        profileId?: string;
        role?: string;
      }
    | undefined;

  if (!auth?.id || auth.role !== "operator") {
    throw new Error("OPERATOR_PROFILE_NOT_FOUND");
  }

  const user = await User.findOne({
    ...(auth.profileId && Types.ObjectId.isValid(auth.profileId)
      ? { _id: new Types.ObjectId(auth.profileId) }
      : { authUserId: auth.id }),
    authUserId: auth.id,
    role: "operator",
    status: "active",
  }).select("_id name email role");

  if (!user) {
    throw new Error("OPERATOR_PROFILE_NOT_FOUND");
  }

  const clinics = await Clinic.find({
    operatorIds: user._id,
    verificationStatus: "approved",
    isActive: true,
  }).select("_id name slug address contact");

  const clinicIds = clinics.map((clinic) => clinic._id as Types.ObjectId);

  return {
    user,
    clinics,
    clinicIds,
  };
}

async function resolveManagedClinic(
  context: OperatorContext,
  clinicId?: string
) {
  if (!context.clinicIds.length) {
    throw new Error("CLINIC_NOT_FOUND");
  }

  if (clinicId) {
    if (!Types.ObjectId.isValid(clinicId)) {
      throw new Error("CLINIC_NOT_FOUND");
    }

    const clinic = context.clinics.find(
      (item) => item._id.toString() === clinicId
    );

    if (!clinic) {
      throw new Error("CLINIC_NOT_FOUND");
    }

    return clinic;
  }

  if (context.clinics.length !== 1) {
    throw new Error("CLINIC_SELECTION_REQUIRED");
  }

  return context.clinics[0];
}

async function resolveClinicDoctor(doctorId: string, clinicId: Types.ObjectId) {
  if (!Types.ObjectId.isValid(doctorId)) {
    throw new Error("DOCTOR_NOT_FOUND");
  }

  const doctor = await Doctor.findOne({
    _id: new Types.ObjectId(doctorId),
    clinicIds: clinicId,
    verificationStatus: "approved",
  });

  if (!doctor) {
    throw new Error("DOCTOR_NOT_FOUND");
  }

  return doctor;
}

function sendError(res: Response, error: unknown) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: error.issues,
    });
  }

  if (error instanceof Error) {
    if (error.message === "OPERATOR_PROFILE_NOT_FOUND") {
      return res.status(403).json({
        success: false,
        message: "Active operator profile was not found.",
      });
    }

    if (error.message === "CLINIC_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Clinic not found or not accessible.",
      });
    }

    if (error.message === "CLINIC_SELECTION_REQUIRED") {
      return res.status(400).json({
        success: false,
        message: "Please select a clinic.",
      });
    }

    if (error.message === "DOCTOR_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "The selected doctor is not approved for this clinic.",
      });
    }

    if (error.message === "RESOURCE_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Requested resource was not found.",
      });
    }

    if (error.message === "SLOT_OVERLAP") {
      return res.status(409).json({
        success: false,
        message: "This slot overlaps with an existing schedule.",
      });
    }

    if (error.message === "INVALID_STATUS") {
      return res.status(400).json({
        success: false,
        message: "This status transition is not allowed.",
      });
    }
  }

  console.error("[Operator Dashboard]", error);

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing the operator request.",
  });
}

async function assertNoSlotOverlap(
  doctorId: Types.ObjectId,
  date: Date,
  startTime: string,
  endTime: string,
  excludeSlotId?: Types.ObjectId
) {
  const { start, end } = dayRange(date);

  const filter: Record<string, unknown> = {
    doctorId,
    date: { $gte: start, $lt: end },
    isActive: true,
    status: { $ne: "blocked" },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };

  if (excludeSlotId) {
    filter._id = { $ne: excludeSlotId };
  }

  if (await Slot.exists(filter)) {
    throw new Error("SLOT_OVERLAP");
  }
}

export const getOperatorOverview = async (_req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);

    const clinicFilter = {
      clinicId: { $in: context.clinicIds },
    };

    const [upcomingAppointments, totalSlots, totalAppointments, totalDoctors] =
      await Promise.all([
        Appointment.countDocuments({
          ...clinicFilter,
          appointmentDate: { $gte: new Date() },
          status: {
            $in: ["pending", "confirmed", "in-progress"],
          },
        }),

        Slot.countDocuments({
          clinicId: { $in: context.clinicIds },
          isActive: true,
        }),

        Appointment.countDocuments(clinicFilter),

        Doctor.countDocuments({
          clinicIds: { $in: context.clinicIds },
          verificationStatus: "approved",
        }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        operator: {
          id: context.user._id.toString(),
          name: context.user.name ?? "",
          email: context.user.email ?? "",
        },
        clinics: context.clinics.length,
        statistics: {
          upcomingAppointments,
          totalSlots,
          totalAppointments,
          totalDoctors,
        },
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createOperatorSlot = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);
    const data = createOperatorSlotSchema.parse(req.body);

    const clinic = await resolveManagedClinic(context, data.clinicId);

    const doctor = await resolveClinicDoctor(data.doctorId, clinic._id);

    const date = new Date(data.date);
    const { start } = dayRange(date);

    await assertNoSlotOverlap(doctor._id, date, data.startTime, data.endTime);

    const slot = await Slot.create({
      doctorId: doctor._id,
      clinicId: clinic._id,
      date: start,
      startTime: data.startTime,
      endTime: data.endTime,
      consultationFee: data.consultationFee,
      consultationMode: data.consultationMode,
      status: "available",
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Schedule slot created successfully.",
      data: slot,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getOperatorSlots = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);

    const requestedClinicId = queryString(req, "clinicId");

    const clinic = requestedClinicId
      ? await resolveManagedClinic(context, requestedClinicId)
      : null;

    const filter: Record<string, any> = {
      clinicId: clinic ? clinic._id : { $in: context.clinicIds },
    };

    const doctorId = queryString(req, "doctorId");

    if (doctorId) {
      if (!Types.ObjectId.isValid(doctorId)) {
        throw new Error("DOCTOR_NOT_FOUND");
      }

      filter.doctorId = new Types.ObjectId(doctorId);
    }

    const date = queryString(req, "date");
    const from = queryString(req, "from");
    const to = queryString(req, "to");

    if (date) {
      const parsed = new Date(date);

      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid date.",
        });
      }

      const range = dayRange(parsed);

      filter.date = {
        $gte: range.start,
        $lt: range.end,
      };
    } else if (from && to) {
      const startDate = new Date(from);
      const endDate = new Date(to);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        startDate > endDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date range.",
        });
      }

      filter.date = {
        $gte: dayRange(startDate).start,
        $lt: dayRange(endDate).end,
      };
    }

    const slots = await Slot.find(filter)
      .populate("doctorId", "professionalTitle")
      .sort({ date: 1, startTime: 1 });

    return res.status(200).json({
      success: true,
      data: slots,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateOperatorSlot = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);
    const data = updateOperatorSlotSchema.parse(req.body);

    const slotId = routeParam(req, "slotId");

    if (!slotId || !Types.ObjectId.isValid(slotId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const slot = await Slot.findOne({
      _id: slotId,
      clinicId: { $in: context.clinicIds },
    });

    if (!slot) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    if (slot.status === "booked" || slot.appointmentId) {
      return res.status(409).json({
        success: false,
        message: "A booked slot cannot be edited.",
      });
    }

    const startTime = data.startTime ?? slot.startTime;
    const endTime = data.endTime ?? slot.endTime;

    if (endTime <= startTime) {
      return res.status(400).json({
        success: false,
        message: "End time must be later than start time.",
      });
    }

    if (data.isActive !== false && data.status !== "blocked") {
      await assertNoSlotOverlap(
        slot.doctorId,
        slot.date,
        startTime,
        endTime,
        slot._id
      );
    }

    Object.assign(slot, data);
    await slot.save();

    return res.status(200).json({
      success: true,
      message: "Schedule slot updated successfully.",
      data: slot,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const removeOperatorSlot = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);
    const slotId = routeParam(req, "slotId");

    if (!slotId || !Types.ObjectId.isValid(slotId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const slot = await Slot.findOne({
      _id: slotId,
      clinicId: { $in: context.clinicIds },
    });

    if (!slot) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    if (slot.status === "booked" || slot.appointmentId) {
      return res.status(409).json({
        success: false,
        message: "A booked slot cannot be removed.",
      });
    }

    slot.isActive = false;
    slot.status = "blocked";

    await slot.save();

    return res.status(200).json({
      success: true,
      message: "Schedule slot removed successfully.",
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getOperatorQueue = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);
    const query = queueQuerySchema.parse(req.query);

    const filter: Record<string, any> = {
      clinicId: { $in: context.clinicIds },
    };

    const clinicId = query.clinicId;

    if (clinicId) {
      const clinic = await resolveManagedClinic(context, clinicId);

      filter.clinicId = clinic._id;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.date) {
      const date = new Date(query.date);

      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid date.",
        });
      }

      const range = dayRange(date);

      filter.appointmentDate = {
        $gte: range.start,
        $lt: range.end,
      };
    }

    const skip = (query.page - 1) * query.limit;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate("patientId", "name email phoneNumber avatarUrl")
        .populate("clinicId", "name address")
        .populate("doctorId", "professionalTitle")
        .populate("slotId", "date startTime endTime")
        .sort({ appointmentDate: 1 })
        .skip(skip)
        .limit(query.limit),

      Appointment.countDocuments(filter),
    ]);

    const ids = appointments.map((item) => item._id);

    const records = await Attendance.find({
      appointmentId: { $in: ids },
    });

    const attendance = new Map(
      records.map((item) => [item.appointmentId.toString(), item.attendance])
    );

    return res.status(200).json({
      success: true,
      data: appointments.map((item) => ({
        ...item.toObject(),
        attendance: attendance.get(item._id.toString()) ?? null,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};

async function findManagedAppointment(
  context: OperatorContext,
  appointmentId: string | undefined
) {
  if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
    throw new Error("RESOURCE_NOT_FOUND");
  }

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    clinicId: { $in: context.clinicIds },
  });

  if (!appointment) {
    throw new Error("RESOURCE_NOT_FOUND");
  }

  return appointment;
}

export const getOperatorAppointmentDetails = async (
  req: Request,
  res: Response
) => {
  try {
    const context = await getOperatorContext(res);

    const appointment = await findManagedAppointment(
      context,
      routeParam(req, "appointmentId")
    );

    await appointment.populate(
      "patientId",
      "name email phoneNumber avatarUrl bio"
    );

    await appointment.populate("clinicId", "name address contact");

    await appointment.populate("slotId", "date startTime endTime");

    const [attendance, prescriptions, notes] = await Promise.all([
      Attendance.findOne({
        appointmentId: appointment._id,
      }),

      Prescription.find({
        appointmentId: appointment._id,
      }).sort({ issuedAt: -1 }),

      ConsultationNote.find({
        appointmentId: appointment._id,
      }).sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        appointment,
        attendance,
        prescriptions,
        consultationNotes: notes,
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateOperatorAttendance = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);
    const data = attendanceSchema.parse(req.body);

    const appointment = await findManagedAppointment(
      context,
      routeParam(req, "appointmentId")
    );

    const record = await Attendance.findOneAndUpdate(
      {
        appointmentId: appointment._id,
      },
      {
        $set: {
          doctorId: appointment.doctorId,
          patientId: appointment.patientId,
          attendance: data.attendance,
          markedAt: new Date(),
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Attendance updated successfully.",
      data: record,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateOperatorAppointmentProgress = async (
  req: Request,
  res: Response
) => {
  try {
    const context = await getOperatorContext(res);

    const data = updateAppointmentProgressSchema.parse(req.body);

    const appointment = await findManagedAppointment(
      context,
      routeParam(req, "appointmentId")
    );

    if (["cancelled", "rejected", "no-show"].includes(appointment.status)) {
      throw new Error("INVALID_STATUS");
    }

    if (
      data.status === "in-progress" &&
      !["pending", "confirmed"].includes(appointment.status)
    ) {
      throw new Error("INVALID_STATUS");
    }

    if (data.status === "completed" && appointment.status !== "in-progress") {
      throw new Error("INVALID_STATUS");
    }

    appointment.status = data.status;

    if (data.status === "in-progress") {
      appointment.startedAt = new Date();
    }

    if (data.status === "completed") {
      appointment.completedAt = new Date();
    }

    await appointment.save();

    return res.status(200).json({
      success: true,
      message: "Appointment progress updated.",
      data: appointment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createOperatorPrescription = async (
  req: Request,
  res: Response
) => {
  try {
    const context = await getOperatorContext(res);

    const data = createPrescriptionSchema.parse(req.body);

    const appointment = await findManagedAppointment(
      context,
      routeParam(req, "appointmentId")
    );

    if (!["in-progress", "completed"].includes(appointment.status)) {
      return res.status(409).json({
        success: false,
        message:
          "A prescription can only be issued during or after consultation.",
      });
    }

    // Fix: Omit optional properties when their value is undefined.
    const medicines = data.medicines.map((medicine) => ({
      name: medicine.name,
      dosage: medicine.dosage,
      frequency: medicine.frequency,
      duration: medicine.duration,
      ...(medicine.instructions !== undefined
        ? { instructions: medicine.instructions }
        : {}),
    }));

    const prescription = await Prescription.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      diagnosis: data.diagnosis,
      medicines,
      advice: data.advice ?? "",
      ...(data.followUpDate ? { followUpDate: data.followUpDate } : {}),
      issuedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Prescription issued successfully.",
      data: prescription,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createOperatorConsultationNote = async (
  req: Request,
  res: Response
) => {
  try {
    const context = await getOperatorContext(res);

    const data = createConsultationNoteSchema.parse(req.body);

    const appointment = await findManagedAppointment(
      context,
      routeParam(req, "appointmentId")
    );

    const note = await ConsultationNote.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      title: data.title,
      content: data.content,
      attachments: data.attachments ?? [],
    });

    return res.status(201).json({
      success: true,
      message: "Consultation note saved successfully.",
      data: note,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getOperatorAnalytics = async (req: Request, res: Response) => {
  try {
    const context = await getOperatorContext(res);

    const requestedClinicId = queryString(req, "clinicId");

    const clinic = requestedClinicId
      ? await resolveManagedClinic(context, requestedClinicId)
      : null;

    const match: Record<string, any> = {
      clinicId: clinic ? clinic._id : { $in: context.clinicIds },
    };

    const [
      total,
      completed,
      pending,
      cancelled,
      appointmentIds,
      monthlyAppointments,
      doctors,
    ] = await Promise.all([
      Appointment.countDocuments(match),

      Appointment.countDocuments({
        ...match,
        status: "completed",
      }),

      Appointment.countDocuments({
        ...match,
        status: {
          $in: ["pending", "confirmed", "in-progress"],
        },
      }),

      Appointment.countDocuments({
        ...match,
        status: "cancelled",
      }),

      Appointment.distinct("_id", match),

      Appointment.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              year: { $year: "$appointmentDate" },
              month: { $month: "$appointmentDate" },
            },
            total: { $sum: 1 },
            completed: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
      ]),

      Doctor.find({
        clinicIds: clinic ? clinic._id : { $in: context.clinicIds },
        verificationStatus: "approved",
      }).select("averageRating totalReviews"),
    ]);

    const revenue = await Payment.aggregate([
      {
        $match: {
          status: "paid",
          appointmentId: {
            $in: appointmentIds,
          },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenueMinor: {
            $sum: "$amountMinor",
          },
          totalPayments: {
            $sum: 1,
          },
        },
      },
    ]);

    const ratings = doctors.reduce(
      (acc, item) => ({
        averageRating: acc.averageRating + (item.averageRating ?? 0),

        totalReviews: acc.totalReviews + (item.totalReviews ?? 0),
      }),
      {
        averageRating: 0,
        totalReviews: 0,
      }
    );

    const ratingCount = doctors.filter(
      (item) => (item.totalReviews ?? 0) > 0
    ).length;

    return res.status(200).json({
      success: true,
      data: {
        appointments: {
          total,
          completed,
          pending,
          cancelled,
        },

        earnings: {
          totalRevenueMinor: revenue[0]?.totalRevenueMinor ?? 0,

          totalRevenue: (revenue[0]?.totalRevenueMinor ?? 0) / 100,

          currency: "BDT",

          totalPayments: revenue[0]?.totalPayments ?? 0,
        },

        feedback: {
          averageRating: ratingCount ? ratings.averageRating / ratingCount : 0,

          totalReviews: ratings.totalReviews,
        },

        monthlyAppointments,
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};
