import { randomUUID } from "node:crypto";
import mongoose, { Types } from "mongoose";

import Appointment, {
  APPOINTMENT_STATUS,
  APPOINTMENT_PAYMENT_STATUS,
  type AppointmentDocument,
} from "../../models/appointment.model.js";

import Doctor from "../../models/doctor.model.js";
import Slot, { SLOT_STATUS } from "../../models/slot.model.js";
import DoctorBookingLock from "../../models/doctor-booking-lock.model.js";

import { DOCTOR_VERIFICATION_STATUS } from "../../config/constants.js";

import { reserveSlot } from "../slots/slot.service.js";
import type { CreateAppointmentInput } from "./appointment.validation.js";

// ============================================
// Booking Error
// ============================================

export class AppointmentBookingError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AppointmentBookingError";
    this.statusCode = statusCode;

    Object.setPrototypeOf(this, AppointmentBookingError.prototype);
  }
}

// ============================================
// Input Types
// ============================================

interface BookAppointmentOptions {
  patientId: string;
  input: CreateAppointmentInput;
}

// ============================================
// Date Helpers
// ============================================

const getUtcDayRange = (
  date: Date
): {
  dayStart: Date;
  dayEnd: Date;
} => {
  const dayStart = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );

  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  return { dayStart, dayEnd };
};

// ============================================
// Doctor Booking Lock
// ============================================

const acquireDoctorBookingLock = async ({
  doctorId,
  date,
  session,
}: {
  doctorId: Types.ObjectId;
  date: Date;
  session: mongoose.ClientSession;
}): Promise<void> => {
  const { dayStart } = getUtcDayRange(date);

  // Use the native MongoDB collection API to avoid the
  // Mongoose Model.updateOne() TypeScript overload issue.
  await DoctorBookingLock.collection.updateOne(
    {
      doctorId,
      date: dayStart,
    },
    {
      $setOnInsert: {
        doctorId,
        date: dayStart,
      },
      $inc: {
        version: 1,
      },
    },
    {
      upsert: true,
      session,
    }
  );
};

// ============================================
// Overlapping Appointment Detection
// ============================================

const hasOverlappingAppointment = async ({
  doctorId,
  requestedSlot,
  session,
}: {
  doctorId: Types.ObjectId;
  requestedSlot: {
    date: Date;
    startTime: string;
    endTime: string;
  };
  session: mongoose.ClientSession;
}): Promise<boolean> => {
  const { dayStart, dayEnd } = getUtcDayRange(requestedSlot.date);

  const activeAppointments = await Appointment.find({
    doctorId,
    appointmentDate: {
      $gte: dayStart,
      $lt: dayEnd,
    },
    status: {
      $in: [
        APPOINTMENT_STATUS.PENDING,
        APPOINTMENT_STATUS.CONFIRMED,
        APPOINTMENT_STATUS.IN_PROGRESS,
      ],
    },
  })
    .select("slotId")
    .session(session)
    .lean()
    .exec();

  if (activeAppointments.length === 0) {
    return false;
  }

  const existingSlotIds = activeAppointments
    .map((appointment) => appointment.slotId)
    .filter((slotId) => slotId != null);

  if (existingSlotIds.length === 0) {
    return false;
  }

  const existingSlots = await Slot.find({
    _id: {
      $in: existingSlotIds,
    },
  })
    .select("startTime endTime")
    .session(session)
    .lean()
    .exec();

  return existingSlots.some(
    (existingSlot) =>
      existingSlot.startTime < requestedSlot.endTime &&
      existingSlot.endTime > requestedSlot.startTime
  );
};

// ============================================
// Book Appointment
// ============================================

export const bookAppointment = async ({
  patientId,
  input,
}: BookAppointmentOptions): Promise<AppointmentDocument> => {
  if (!Types.ObjectId.isValid(patientId)) {
    throw new AppointmentBookingError("Invalid patient account.", 401);
  }

  if (!Types.ObjectId.isValid(input.slotId)) {
    throw new AppointmentBookingError(
      "Please select a valid appointment slot.",
      400
    );
  }

  const patientObjectId = new Types.ObjectId(patientId);
  const slotObjectId = new Types.ObjectId(input.slotId);

  const session = await mongoose.startSession();

  let createdAppointment: AppointmentDocument | null = null;

  try {
    await session.withTransaction(async () => {
      createdAppointment = null;

      // 1. Find requested slot

      const slot = await Slot.findById(slotObjectId).session(session).exec();

      if (!slot || !slot.isActive || slot.status !== SLOT_STATUS.AVAILABLE) {
        throw new AppointmentBookingError(
          "This appointment slot is no longer available. Please select another slot.",
          409
        );
      }

      // 2. Prevent past-date booking

      const { dayStart } = getUtcDayRange(slot.date);
      const { dayStart: todayStart } = getUtcDayRange(new Date());

      if (dayStart.getTime() < todayStart.getTime()) {
        throw new AppointmentBookingError(
          "You cannot book an appointment for a past date.",
          400
        );
      }

      // 3. Validate doctor

      const doctor = await Doctor.findById(slot.doctorId)
        .session(session)
        .exec();

      if (
        !doctor ||
        doctor.verificationStatus !== DOCTOR_VERIFICATION_STATUS.APPROVED ||
        !doctor.isAcceptingPatients
      ) {
        throw new AppointmentBookingError(
          "This doctor is currently unavailable for appointments.",
          409
        );
      }

      if (!doctor.consultationModes.includes(slot.consultationMode)) {
        throw new AppointmentBookingError(
          "This doctor does not support the selected consultation mode.",
          409
        );
      }

      // 4. Acquire doctor/day booking lock.
      // All booking attempts for the same doctor and day
      // must acquire this lock inside their transaction.

      await acquireDoctorBookingLock({
        doctorId: doctor._id,
        date: slot.date,
        session,
      });

      // 5. Check overlapping appointments.

      const overlappingAppointment = await hasOverlappingAppointment({
        doctorId: doctor._id,
        requestedSlot: {
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
        },
        session,
      });

      if (overlappingAppointment) {
        throw new AppointmentBookingError(
          "This doctor already has an appointment during the selected time. Please choose another slot.",
          409
        );
      }

      // 6. Prepare appointment data

      const bookingReference = `CN-${randomUUID()
        .replace(/-/g, "")
        .slice(0, 12)
        .toUpperCase()}`;

      const appointmentData = {
        bookingReference,
        patientId: patientObjectId,
        doctorId: doctor._id,
        ...(slot.clinicId ? { clinicId: slot.clinicId } : {}),
        slotId: slot._id,
        appointmentDate: slot.date,
        consultationMode: slot.consultationMode,
        consultationFee: slot.consultationFee,
        currency: "BDT",
        status: APPOINTMENT_STATUS.PENDING,
        paymentStatus: APPOINTMENT_PAYMENT_STATUS.UNPAID,
        symptoms: input.symptoms ?? "",
        patientNotes: input.patientNotes ?? "",
      };

      // 7. Create appointment

      const appointment = new Appointment(appointmentData);

      await appointment.save({ session });

      // 8. Atomically reserve requested slot

      const reservedSlot = await reserveSlot({
        slotId: slot._id.toString(),
        doctorId: doctor._id.toString(),
        appointmentId: appointment._id.toString(),
        session,
      });

      if (!reservedSlot) {
        throw new AppointmentBookingError(
          "This appointment slot has already been reserved. Please select another slot.",
          409
        );
      }

      createdAppointment = appointment;
    });

    if (!createdAppointment) {
      throw new Error("Appointment booking could not be completed.");
    }

    return createdAppointment as AppointmentDocument;
  } catch (error) {
    if (error instanceof AppointmentBookingError) {
      throw error;
    }

    const mongoError = error as {
      code?: number;
      message?: string;
      errorLabels?: string[];
    };

    if (
      mongoError.code === 11000 ||
      mongoError.code === 112 ||
      mongoError.code === 251 ||
      mongoError.errorLabels?.includes("TransientTransactionError")
    ) {
      throw new AppointmentBookingError(
        "The doctor's schedule or selected slot has just been updated. Please refresh the available slots and try again.",
        409
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};
