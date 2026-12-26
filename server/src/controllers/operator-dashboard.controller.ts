import type { Request, Response } from "express";
import { Types, type Document } from "mongoose";
import { ZodError } from "zod";

import User from "../models/user.model.js";
import Doctor, { type DoctorDocument } from "../models/doctor.model.js";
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

type AuthUser = {
  id: string;
  email: string;
  role: string;
};

type OperatorContext = {
  user: Document;
  doctor: DoctorDocument;
};

type SlotOverlapOptions = {
  doctorId: Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
  excludeSlotId?: Types.ObjectId;
};

/* -------------------------------------------------------------------------- */
/*                                HELPERS                                     */
/* -------------------------------------------------------------------------- */

/**
 * Express 5 route parameters can be string | string[] | undefined.
 * This helper safely returns a single string.
 */
const getRouteParam = (req: Request, name: string): string | null => {
  const value = req.params[name];

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
};

const getQueryString = (req: Request, name: string): string | undefined => {
  const value = req.query[name];

  return typeof value === "string" ? value : undefined;
};

const sendError = (
  res: Response,
  error: unknown,
  message = "Something went wrong."
) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: error.issues,
    });
  }

  if (
    error instanceof Error &&
    ["OPERATOR_PROFILE_NOT_FOUND", "DOCTOR_PROFILE_NOT_FOUND"].includes(
      error.message
    )
  ) {
    return res.status(403).json({
      success: false,
      message: "An approved doctor profile is required.",
    });
  }

  if (error instanceof Error && error.message === "CLINIC_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: "Clinic not found or not accessible.",
    });
  }

  if (error instanceof Error && error.message === "RESOURCE_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: "Requested resource was not found.",
    });
  }

  if (error instanceof Error && error.message === "SLOT_OVERLAP") {
    return res.status(409).json({
      success: false,
      message: "This slot overlaps with an existing schedule.",
    });
  }

  if (error instanceof Error && error.message === "INVALID_STATUS") {
    return res.status(400).json({
      success: false,
      message: "This status transition is not allowed.",
    });
  }

  console.error("[Operator Dashboard]", error);

  return res.status(500).json({
    success: false,
    message,
  });
};

const getAuthUser = (res: Response): AuthUser | null => {
  return (res.locals.authUser as AuthUser | undefined) ?? null;
};

/**
 * Better Auth user -> internal User profile -> Doctor profile.
 *
 * Doctor.userId references the internal User profile _id.
 * It does not reference Better Auth authUserId.
 */
const getOperatorContext = async (res: Response): Promise<OperatorContext> => {
  const authUser = getAuthUser(res);

  if (!authUser?.id || authUser.role !== "operator") {
    throw new Error("OPERATOR_PROFILE_NOT_FOUND");
  }

  const user = await User.findOne({
    authUserId: authUser.id,
    role: "operator",
    status: "active",
  });

  if (!user) {
    throw new Error("OPERATOR_PROFILE_NOT_FOUND");
  }

  const doctor = await Doctor.findOne({
    userId: user._id,
    verificationStatus: "approved",
  });

  if (!doctor) {
    throw new Error("DOCTOR_PROFILE_NOT_FOUND");
  }

  return {
    user,
    doctor,
  };
};

/**
 * Resolve a clinic associated with the authenticated doctor's profile.
 */
const resolveClinic = async (doctorId: Types.ObjectId, clinicId?: string) => {
  const doctor = await Doctor.findById(doctorId).select("clinicIds");

  if (!doctor || !doctor.clinicIds?.length) {
    throw new Error("CLINIC_NOT_FOUND");
  }

  let selectedClinicId: Types.ObjectId;

  if (clinicId) {
    if (!Types.ObjectId.isValid(clinicId)) {
      throw new Error("CLINIC_NOT_FOUND");
    }

    selectedClinicId = new Types.ObjectId(clinicId);

    const isAssociated = doctor.clinicIds.some(
      (id) => id.toString() === selectedClinicId.toString()
    );

    if (!isAssociated) {
      throw new Error("CLINIC_NOT_FOUND");
    }
  } else {
    if (doctor.clinicIds.length !== 1) {
      throw new Error("CLINIC_NOT_FOUND");
    }

    selectedClinicId = doctor.clinicIds[0] as Types.ObjectId;
  }

  const clinic = await Clinic.findOne({
    _id: selectedClinicId,
    verificationStatus: "approved",
    isActive: true,
  });

  if (!clinic) {
    throw new Error("CLINIC_NOT_FOUND");
  }

  return clinic;
};

const getDayRange = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
};

/**
 * Detect overlapping active slots for the same doctor and date.
 *
 * Note: This performs an overlap check before writing. It does not by
 * itself serialize simultaneous requests; database-level concurrency
 * protection is a separate hardening step.
 */
const assertNoSlotOverlap = async ({
  doctorId,
  date,
  startTime,
  endTime,
  excludeSlotId,
}: SlotOverlapOptions): Promise<void> => {
  const { start, end } = getDayRange(date);

  const query: Record<string, unknown> = {
    doctorId,
    date: {
      $gte: start,
      $lt: end,
    },
    isActive: true,
    status: {
      $ne: "blocked",
    },
    startTime: {
      $lt: endTime,
    },
    endTime: {
      $gt: startTime,
    },
  };

  if (excludeSlotId) {
    query._id = {
      $ne: excludeSlotId,
    };
  }

  const overlappingSlot = await Slot.findOne(query).select("_id");

  if (overlappingSlot) {
    throw new Error("SLOT_OVERLAP");
  }
};

/* -------------------------------------------------------------------------- */
/*                                  OVERVIEW                                  */
/* -------------------------------------------------------------------------- */

export const getOperatorOverview = async (_req: Request, res: Response) => {
  try {
    const { doctor } = await getOperatorContext(res);

    const [upcomingAppointments, totalSlots, totalAppointments] =
      await Promise.all([
        Appointment.countDocuments({
          doctorId: doctor._id,
          appointmentDate: {
            $gte: new Date(),
          },
          status: {
            $in: ["pending", "confirmed", "in-progress"],
          },
        }),

        Slot.countDocuments({
          doctorId: doctor._id,
          isActive: true,
        }),

        Appointment.countDocuments({
          doctorId: doctor._id,
        }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        doctor: {
          id: doctor._id,
          professionalTitle: doctor.professionalTitle,
          experienceYears: doctor.experienceYears,
          isAcceptingPatients: doctor.isAcceptingPatients,
        },
        statistics: {
          upcomingAppointments,
          totalSlots,
          totalAppointments,
        },
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};

/* -------------------------------------------------------------------------- */
/*                              SCHEDULE & SLOTS                              */
/* -------------------------------------------------------------------------- */

export const createOperatorSlot = async (req: Request, res: Response) => {
  try {
    const { doctor } = await getOperatorContext(res);
    const data = createOperatorSlotSchema.parse(req.body);

    const clinicId =
      getQueryString(req, "clinicId") ??
      (typeof req.body.clinicId === "string" ? req.body.clinicId : undefined);

    const clinic = await resolveClinic(doctor._id, clinicId);

    const date = new Date(data.date);
    const { start } = getDayRange(date);

    await assertNoSlotOverlap({
      doctorId: doctor._id,
      date,
      startTime: data.startTime,
      endTime: data.endTime,
    });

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
    const { doctor } = await getOperatorContext(res);

    const clinic = await resolveClinic(
      doctor._id,
      getQueryString(req, "clinicId")
    );

    const filter: Record<string, unknown> = {
      doctorId: doctor._id,
      clinicId: clinic._id,
    };

    const dateQuery = getQueryString(req, "date");
    const fromQuery = getQueryString(req, "from");
    const toQuery = getQueryString(req, "to");

    if (dateQuery) {
      const date = new Date(dateQuery);

      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid date.",
        });
      }

      const { start, end } = getDayRange(date);

      filter.date = {
        $gte: start,
        $lt: end,
      };
    } else if (fromQuery && toQuery) {
      const from = new Date(fromQuery);
      const to = new Date(toQuery);

      if (
        Number.isNaN(from.getTime()) ||
        Number.isNaN(to.getTime()) ||
        from > to
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date range.",
        });
      }

      const { start } = getDayRange(from);
      const { end } = getDayRange(to);

      filter.date = {
        $gte: start,
        $lt: end,
      };
    }

    const slots = await Slot.find(filter).sort({
      date: 1,
      startTime: 1,
    });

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
    const { doctor } = await getOperatorContext(res);
    const data = updateOperatorSlotSchema.parse(req.body);

    const slotId = getRouteParam(req, "slotId");

    if (!slotId || !Types.ObjectId.isValid(slotId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const slot = await Slot.findOne({
      _id: slotId,
      doctorId: doctor._id,
    });

    if (!slot) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    if (slot.status === "booked") {
      return res.status(409).json({
        success: false,
        message: "A booked slot cannot be edited or removed.",
      });
    }

    const nextStart = data.startTime ?? slot.startTime;
    const nextEnd = data.endTime ?? slot.endTime;

    if (nextEnd <= nextStart) {
      return res.status(400).json({
        success: false,
        message: "End time must be later than start time.",
      });
    }

    const willBeActive = data.isActive ?? slot.isActive;

    const willBeAvailable =
      data.status === "available" ||
      (data.status === undefined && slot.status !== "blocked");

    if (willBeActive && willBeAvailable) {
      await assertNoSlotOverlap({
        doctorId: doctor._id,
        date: slot.date,
        startTime: nextStart,
        endTime: nextEnd,
        excludeSlotId: slot._id,
      });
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
    const { doctor } = await getOperatorContext(res);

    const slotId = getRouteParam(req, "slotId");

    if (!slotId || !Types.ObjectId.isValid(slotId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const slot = await Slot.findOne({
      _id: slotId,
      doctorId: doctor._id,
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

/* -------------------------------------------------------------------------- */
/*                               PATIENT QUEUE                                */
/* -------------------------------------------------------------------------- */

export const getOperatorQueue = async (req: Request, res: Response) => {
  try {
    const { doctor } = await getOperatorContext(res);
    const query = queueQuerySchema.parse(req.query);

    const filter: Record<string, unknown> = {
      doctorId: doctor._id,
    };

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

      const { start, end } = getDayRange(date);

      filter.appointmentDate = {
        $gte: start,
        $lt: end,
      };
    }

    const skip = (query.page - 1) * query.limit;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate("patientId", "name email phoneNumber avatarUrl")
        .populate("clinicId", "name address")
        .populate("slotId", "date startTime endTime")
        .sort({
          appointmentDate: 1,
        })
        .skip(skip)
        .limit(query.limit),

      Appointment.countDocuments(filter),
    ]);

    const appointmentIds = appointments.map((appointment) => appointment._id);

    const attendanceRecords = await Attendance.find({
      appointmentId: {
        $in: appointmentIds,
      },
    });

    const attendanceMap = new Map(
      attendanceRecords.map((record) => [
        record.appointmentId.toString(),
        record.attendance,
      ])
    );

    const data = appointments.map((appointment) => ({
      ...appointment.toObject(),
      attendance: attendanceMap.get(appointment._id.toString()) ?? null,
    }));

    return res.status(200).json({
      success: true,
      data,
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

export const getOperatorAppointmentDetails = async (
  req: Request,
  res: Response
) => {
  try {
    const { doctor } = await getOperatorContext(res);

    const appointmentId = getRouteParam(req, "appointmentId");

    if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctorId: doctor._id,
    })
      .populate("patientId", "name email phoneNumber avatarUrl bio")
      .populate("clinicId", "name address contact")
      .populate("slotId", "date startTime endTime");

    if (!appointment) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const [attendance, prescriptions, notes] = await Promise.all([
      Attendance.findOne({
        appointmentId: appointment._id,
      }),

      Prescription.find({
        appointmentId: appointment._id,
      }).sort({
        issuedAt: -1,
      }),

      ConsultationNote.find({
        appointmentId: appointment._id,
      }).sort({
        createdAt: -1,
      }),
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

/* -------------------------------------------------------------------------- */
/*                          ATTENDANCE & PROGRESS                             */
/* -------------------------------------------------------------------------- */

export const updateOperatorAttendance = async (req: Request, res: Response) => {
  try {
    const { doctor } = await getOperatorContext(res);
    const data = attendanceSchema.parse(req.body);

    const appointmentId = getRouteParam(req, "appointmentId");

    if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctorId: doctor._id,
    });

    if (!appointment) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const attendance = await Attendance.findOneAndUpdate(
      {
        appointmentId: appointment._id,
      },
      {
        $set: {
          doctorId: doctor._id,
          patientId: appointment.patientId,
          attendance: data.attendance,
          markedAt: new Date(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Attendance updated successfully.",
      data: attendance,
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
    const { doctor } = await getOperatorContext(res);
    const data = updateAppointmentProgressSchema.parse(req.body);

    const appointmentId = getRouteParam(req, "appointmentId");

    if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctorId: doctor._id,
    });

    if (!appointment) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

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

/* -------------------------------------------------------------------------- */
/*                                PRESCRIPTION                                */
/* -------------------------------------------------------------------------- */

export const createOperatorPrescription = async (
  req: Request,
  res: Response
) => {
  try {
    const { doctor } = await getOperatorContext(res);
    const data = createPrescriptionSchema.parse(req.body);

    const appointment = await Appointment.findOne({
      _id: req.params.appointmentId,
      doctorId: doctor._id,
    });

    if (!appointment) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    if (
      appointment.status !== "in-progress" &&
      appointment.status !== "completed"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "A prescription can only be issued during or after consultation.",
      });
    }

    const prescription = await Prescription.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: doctor._id,
      diagnosis: data.diagnosis,
      medicines: data.medicines.map((medicine) => ({
        name: medicine.name,
        dosage: medicine.dosage,
        frequency: medicine.frequency,
        duration: medicine.duration,
        ...(medicine.instructions !== undefined
          ? { instructions: medicine.instructions }
          : {}),
      })),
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

/* -------------------------------------------------------------------------- */
/*                            CONSULTATION NOTES                              */
/* -------------------------------------------------------------------------- */

export const createOperatorConsultationNote = async (
  req: Request,
  res: Response
) => {
  try {
    const { doctor } = await getOperatorContext(res);
    const data = createConsultationNoteSchema.parse(req.body);

    const appointmentId = getRouteParam(req, "appointmentId");

    if (!appointmentId || !Types.ObjectId.isValid(appointmentId)) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctorId: doctor._id,
    });

    if (!appointment) {
      throw new Error("RESOURCE_NOT_FOUND");
    }

    const note = await ConsultationNote.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: doctor._id,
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

/* -------------------------------------------------------------------------- */
/*                             ANALYTICS & EARNINGS                           */
/* -------------------------------------------------------------------------- */

export const getOperatorAnalytics = async (req: Request, res: Response) => {
  try {
    const { doctor } = await getOperatorContext(res);

    let clinicId: Types.ObjectId | undefined;

    const requestedClinicId = getQueryString(req, "clinicId");

    if (requestedClinicId) {
      const clinic = await resolveClinic(doctor._id, requestedClinicId);

      clinicId = clinic._id;
    } else if (doctor.clinicIds.length === 1) {
      const clinic = await resolveClinic(doctor._id);
      clinicId = clinic._id;
    }

    const match: Record<string, unknown> = {
      doctorId: doctor._id,
    };

    if (clinicId) {
      match.clinicId = clinicId;
    }

    const [
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      cancelledAppointments,
      appointmentIds,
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
    ]);

    const [revenueResult, monthlyAppointments] = await Promise.all([
      Payment.aggregate([
        {
          $match: {
            appointmentId: {
              $in: appointmentIds,
            },
            status: "paid",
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
      ]),

      Appointment.aggregate([
        {
          $match: match,
        },
        {
          $group: {
            _id: {
              year: {
                $year: "$appointmentDate",
              },
              month: {
                $month: "$appointmentDate",
              },
            },
            total: {
              $sum: 1,
            },
            completed: {
              $sum: {
                $cond: [
                  {
                    $eq: ["$status", "completed"],
                  },
                  1,
                  0,
                ],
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
    ]);

    const revenue = revenueResult[0] ?? {
      totalRevenueMinor: 0,
      totalPayments: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        appointments: {
          total: totalAppointments,
          completed: completedAppointments,
          pending: pendingAppointments,
          cancelled: cancelledAppointments,
        },
        earnings: {
          totalRevenueMinor: revenue.totalRevenueMinor,
          totalRevenue: revenue.totalRevenueMinor / 100,
          currency: "BDT",
          totalPayments: revenue.totalPayments,
        },
        feedback: {
          averageRating: doctor.averageRating ?? 0,
          totalReviews: doctor.totalReviews ?? 0,
        },
        monthlyAppointments,
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};
