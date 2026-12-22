import type { Request, Response, RequestHandler } from "express";
import { Types } from "mongoose";

import User, { type UserDocument } from "../../models/user.model.js";
import Doctor, { type DoctorDocument } from "../../models/doctor.model.js";
import Slot, { SLOT_STATUS, type ISlot } from "../../models/slot.model.js";

import {
  USER_ROLES,
  ACCOUNT_STATUS,
  DOCTOR_VERIFICATION_STATUS,
  PAGINATION,
} from "../../config/constants.js";

import {
  createSlotSchema,
  updateSlotSchema,
  slotIdSchema,
} from "./slot.validator.js";

// ============================================
// Authenticated User
// ============================================

interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

const getAuthUser = (res: Response): AuthenticatedUser | undefined => {
  return res.locals.authUser as AuthenticatedUser | undefined;
};

// ============================================
// Doctor Resolution Type
// ============================================

type DoctorResolution =
  | {
      error: string;
      status: 401 | 403 | 404;
    }
  | {
      user: UserDocument;
      doctor: DoctorDocument;
    };

// ============================================
// Common Helpers
// ============================================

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

const normalizeDate = (date: Date): Date => {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
};

const getDateRange = (value: string): { $gte: Date; $lt: Date } | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const start = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(start.getTime()) ||
    start.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return {
    $gte: start,
    $lt: end,
  };
};

const isTodayOrFuture = (date: Date): boolean => {
  return normalizeDate(date).getTime() >= normalizeDate(new Date()).getTime();
};

const getPagination = (req: Request) => {
  const pageValue = Number(req.query.page);
  const limitValue = Number(req.query.limit);

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? pageValue
      : PAGINATION.DEFAULT_PAGE;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, PAGINATION.MAX_LIMIT)
      : PAGINATION.DEFAULT_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// ============================================
// Resolve Approved Doctor
// ============================================

const getApprovedDoctor = async (res: Response): Promise<DoctorResolution> => {
  const authUser = getAuthUser(res);

  if (!authUser) {
    return {
      error: "Authentication required.",
      status: 401,
    };
  }

  if (authUser.role !== USER_ROLES.DOCTOR) {
    return {
      error: "Only doctors can manage their slots.",
      status: 403,
    };
  }

  const user = await User.findOne({
    authUserId: authUser.id,
  }).exec();

  if (!user) {
    return {
      error: "User profile not found.",
      status: 404,
    };
  }

  if (
    user.role !== USER_ROLES.DOCTOR ||
    user.status !== ACCOUNT_STATUS.ACTIVE
  ) {
    return {
      error: "Your account is not authorized to manage slots.",
      status: 403,
    };
  }

  const doctor = await Doctor.findOne({
    userId: user._id,
  }).exec();

  if (!doctor) {
    return {
      error: "Doctor profile not found.",
      status: 404,
    };
  }

  if (doctor.verificationStatus !== DOCTOR_VERIFICATION_STATUS.APPROVED) {
    return {
      error: "Your doctor profile has not been approved.",
      status: 403,
    };
  }

  return {
    user,
    doctor,
  };
};

// ============================================
// 1. Create Slot
// ============================================

export const createSlot: RequestHandler = async (req, res, next) => {
  try {
    const validation = createSlotSchema.safeParse(req.body);

    if (!validation.success) {
      sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid slot data."
      );
      return;
    }

    const doctorResult = await getApprovedDoctor(res);

    if ("error" in doctorResult) {
      sendError(res, doctorResult.status, doctorResult.error);
      return;
    }

    const { doctor } = doctorResult;
    const data = validation.data;

    if (!doctor.isAcceptingPatients) {
      sendError(res, 403, "You are currently not accepting patients.");
      return;
    }

    if (!doctor.consultationModes.includes(data.consultationMode)) {
      sendError(
        res,
        400,
        "This consultation mode is not enabled in your doctor profile."
      );
      return;
    }

    if (data.clinicId) {
      const clinicId = new Types.ObjectId(data.clinicId);

      const hasClinic = doctor.clinicIds.some(
        (id: Types.ObjectId) => id.toString() === clinicId.toString()
      );

      if (!hasClinic) {
        sendError(
          res,
          403,
          "This clinic is not associated with your doctor profile."
        );
        return;
      }
    }

    const slot = await Slot.create({
      doctorId: doctor._id,

      ...(data.clinicId ? { clinicId: new Types.ObjectId(data.clinicId) } : {}),

      date: normalizeDate(data.date),
      startTime: data.startTime,
      endTime: data.endTime,
      consultationFee: data.consultationFee,
      consultationMode: data.consultationMode,
      status: SLOT_STATUS.AVAILABLE,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Slot created successfully.",
      data: slot,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 2. Get My Slots
// ============================================

export const getMySlots: RequestHandler = async (req, res, next) => {
  try {
    const doctorResult = await getApprovedDoctor(res);

    if ("error" in doctorResult) {
      sendError(res, doctorResult.status, doctorResult.error);
      return;
    }

    const { doctor } = doctorResult;
    const { page, limit, skip } = getPagination(req);

    let dateRange: { $gte: Date; $lt: Date } | undefined;

    if (typeof req.query.date === "string") {
      const parsedDateRange = getDateRange(req.query.date);

      if (!parsedDateRange) {
        sendError(res, 400, "Invalid date filter. Use YYYY-MM-DD.");
        return;
      }

      dateRange = parsedDateRange;
    }

    const validStatuses = Object.values(SLOT_STATUS);
    const requestedStatus = req.query.status;

    const status =
      typeof requestedStatus === "string" &&
      validStatuses.includes(
        requestedStatus as (typeof SLOT_STATUS)[keyof typeof SLOT_STATUS]
      )
        ? (requestedStatus as (typeof SLOT_STATUS)[keyof typeof SLOT_STATUS])
        : undefined;

    const isActive =
      req.query.isActive === "true"
        ? true
        : req.query.isActive === "false"
        ? false
        : undefined;

    const filter = {
      doctorId: doctor._id,

      ...(status !== undefined ? { status } : {}),

      ...(isActive !== undefined ? { isActive } : {}),

      ...(dateRange !== undefined ? { date: dateRange } : {}),
    };

    const [slots, total] = await Promise.all([
      Slot.find(filter)
        .sort({ date: 1, startTime: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),

      Slot.countDocuments(filter).exec(),
    ]);

    res.status(200).json({
      success: true,
      message: "Your slots retrieved successfully.",
      data: slots,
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
// 3. Get Available Slots (Public)
// ============================================

export const getAvailableSlots: RequestHandler = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req);

    let dateRange: { $gte: Date; $lt: Date } = {
      $gte: normalizeDate(new Date()),
      $lt: new Date("9999-12-31T23:59:59.999Z"),
    };

    if (typeof req.query.date === "string") {
      const parsedDateRange = getDateRange(req.query.date);

      if (!parsedDateRange) {
        sendError(res, 400, "Invalid date filter. Use YYYY-MM-DD.");
        return;
      }

      if (parsedDateRange.$gte < normalizeDate(new Date())) {
        sendError(
          res,
          400,
          "Available slots cannot be searched for past dates."
        );
        return;
      }

      dateRange = parsedDateRange;
    }

    let requestedDoctorId: Types.ObjectId | undefined;

    if (typeof req.query.doctorId === "string") {
      if (!Types.ObjectId.isValid(req.query.doctorId)) {
        sendError(res, 400, "Invalid doctor ID.");
        return;
      }

      requestedDoctorId = new Types.ObjectId(req.query.doctorId);
    }

    let consultationMode: "online" | "in-person" | undefined;

    if (
      req.query.consultationMode === "online" ||
      req.query.consultationMode === "in-person"
    ) {
      consultationMode = req.query.consultationMode;
    }

    // Only approved doctors who are accepting patients
    // can have publicly visible available slots.
    const approvedDoctorIds = await Doctor.find({
      verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
      isAcceptingPatients: true,
    })
      .distinct("_id")
      .exec();

    const filter = {
      status: SLOT_STATUS.AVAILABLE,
      isActive: true,
      date: dateRange,

      doctorId: requestedDoctorId
        ? {
            $in: approvedDoctorIds,
            $eq: requestedDoctorId,
          }
        : {
            $in: approvedDoctorIds,
          },

      ...(consultationMode !== undefined ? { consultationMode } : {}),
    };

    const [slots, total] = await Promise.all([
      Slot.find(filter)
        .populate({
          path: "doctorId",
          select: "professionalTitle departmentIds averageRating",
        })
        .sort({ date: 1, startTime: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),

      Slot.countDocuments(filter).exec(),
    ]);

    res.status(200).json({
      success: true,
      message: "Available slots retrieved successfully.",
      data: slots,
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
// 4. Get Single Available Slot (Public)
// ============================================

export const getSlotById: RequestHandler = async (req, res, next) => {
  try {
    const validation = slotIdSchema.safeParse(req.params);

    if (!validation.success) {
      sendError(res, 400, "Invalid slot ID.");
      return;
    }

    const slot = await Slot.findOne({
      _id: new Types.ObjectId(validation.data.slotId),
      status: SLOT_STATUS.AVAILABLE,
      isActive: true,
      date: {
        $gte: normalizeDate(new Date()),
      },
    })
      .populate({
        path: "doctorId",
        match: {
          verificationStatus: DOCTOR_VERIFICATION_STATUS.APPROVED,
          isAcceptingPatients: true,
        },
        select: "professionalTitle departmentIds averageRating",
      })
      .exec();

    if (!slot || !slot.doctorId) {
      sendError(res, 404, "Available slot not found.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Slot retrieved successfully.",
      data: slot,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 5. Update Slot
// ============================================

export const updateSlot: RequestHandler = async (req, res, next) => {
  try {
    const idValidation = slotIdSchema.safeParse(req.params);

    if (!idValidation.success) {
      sendError(res, 400, "Invalid slot ID.");
      return;
    }

    const bodyValidation = updateSlotSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      sendError(
        res,
        400,
        bodyValidation.error.issues[0]?.message ?? "Invalid update data."
      );
      return;
    }

    const doctorResult = await getApprovedDoctor(res);

    if ("error" in doctorResult) {
      sendError(res, doctorResult.status, doctorResult.error);
      return;
    }

    const { doctor } = doctorResult;
    const slotId = new Types.ObjectId(idValidation.data.slotId);

    const existingSlot = await Slot.findOne({
      _id: slotId,
      doctorId: doctor._id,
    }).exec();

    if (!existingSlot) {
      sendError(res, 404, "Slot not found or you do not own this slot.");
      return;
    }

    if (existingSlot.status === SLOT_STATUS.BOOKED) {
      sendError(res, 409, "Booked slots cannot be updated.");
      return;
    }

    const data = bodyValidation.data;

    const nextStartTime = data.startTime ?? existingSlot.startTime;
    const nextEndTime = data.endTime ?? existingSlot.endTime;

    if (nextStartTime >= nextEndTime) {
      sendError(res, 400, "End time must be after start time.");
      return;
    }

    if (
      data.consultationMode !== undefined &&
      !doctor.consultationModes.includes(data.consultationMode)
    ) {
      sendError(
        res,
        400,
        "This consultation mode is not enabled in your doctor profile."
      );
      return;
    }

    const updateData: Partial<ISlot> = {
      ...(data.date !== undefined ? { date: normalizeDate(data.date) } : {}),

      ...(data.startTime !== undefined ? { startTime: data.startTime } : {}),

      ...(data.endTime !== undefined ? { endTime: data.endTime } : {}),

      ...(data.consultationFee !== undefined
        ? { consultationFee: data.consultationFee }
        : {}),

      ...(data.consultationMode !== undefined
        ? { consultationMode: data.consultationMode }
        : {}),

      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    };

    const updatedSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        doctorId: doctor._id,
        status: {
          $ne: SLOT_STATUS.BOOKED,
        },
      },
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
        includeResultMetadata: false,
        runValidators: true,
      }
    ).exec();

    if (!updatedSlot) {
      sendError(
        res,
        409,
        "Slot could not be updated. It may have been booked."
      );
      return;
    }

    res.status(200).json({
      success: true,
      message: "Slot updated successfully.",
      data: updatedSlot,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// 6. Delete Slot (Soft Delete)
// ============================================

export const deleteSlot: RequestHandler = async (req, res, next) => {
  try {
    const validation = slotIdSchema.safeParse(req.params);

    if (!validation.success) {
      sendError(res, 400, "Invalid slot ID.");
      return;
    }

    const doctorResult = await getApprovedDoctor(res);

    if ("error" in doctorResult) {
      sendError(res, doctorResult.status, doctorResult.error);
      return;
    }

    const { doctor } = doctorResult;

    const slotId = new Types.ObjectId(validation.data.slotId);

    const deletedSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        doctorId: doctor._id,
        status: {
          $ne: SLOT_STATUS.BOOKED,
        },
        isActive: true,
      },
      {
        $set: {
          isActive: false,
        },
      },
      {
        returnDocument: "after",
        includeResultMetadata: false,
        runValidators: true,
      }
    ).exec();

    if (!deletedSlot) {
      sendError(res, 404, "Slot not found, already deactivated, or booked.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Slot deactivated successfully.",
      data: deletedSlot,
    });
  } catch (error) {
    next(error);
  }
};
