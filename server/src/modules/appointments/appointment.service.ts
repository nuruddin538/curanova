import { randomUUID } from "node:crypto";
import mongoose, { Types } from "mongoose";

import Appointment, {
  APPOINTMENT_STATUS,
  APPOINTMENT_PAYMENT_STATUS,
  type AppointmentDocument,
} from "../../models/appointment.model.js";

import Doctor from "../../models/doctor.model.js";
import Slot, { SLOT_STATUS } from "../../models/slot.model.js";

import { DOCTOR_VERIFICATION_STATUS } from "../../config/constants.js";

import { reserveSlot } from "../slots/slot.service.js";

import type { CreateAppointmentInput } from "./appointment.validation.js";

export class AppointmentBookingError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AppointmentBookingError";
    this.statusCode = statusCode;
  }
}

interface BookAppointmentOptions {
  patientId: string;
  input: CreateAppointmentInput;
}

export const bookAppointment = async ({
  patientId,
  input,
}: BookAppointmentOptions): Promise<AppointmentDocument> => {
  if (!Types.ObjectId.isValid(patientId)) {
    throw new AppointmentBookingError("Invalid patient profile.", 401);
  }

  const patientObjectId = new Types.ObjectId(patientId);
  const slotObjectId = new Types.ObjectId(input.slotId);

  const session = await mongoose.startSession();

  let createdAppointment: AppointmentDocument | null = null;

  try {
    await session.withTransaction(async () => {
      const slot = await Slot.findById(slotObjectId).session(session).exec();

      if (!slot || !slot.isActive || slot.status !== SLOT_STATUS.AVAILABLE) {
        throw new AppointmentBookingError(
          "This appointment slot is no longer available. Please select another slot.",
          409
        );
      }

      const today = new Date();
      const todayUtc = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate()
        )
      );

      if (slot.date < todayUtc) {
        throw new AppointmentBookingError(
          "Appointments cannot be booked for past dates.",
          400
        );
      }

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
          "This consultation mode is no longer available.",
          409
        );
      }

      const bookingReference = `CN-${randomUUID()
        .replace(/-/g, "")
        .slice(0, 20)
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
        currency: "BDT" as const,
        status: APPOINTMENT_STATUS.PENDING,
        paymentStatus: APPOINTMENT_PAYMENT_STATUS.UNPAID,
        ...(input.symptoms ? { symptoms: input.symptoms } : {}),
        ...(input.patientNotes ? { patientNotes: input.patientNotes } : {}),
      };

      const appointments = await Appointment.create([appointmentData], {
        session,
      });

      const appointment = appointments[0];

      if (!appointment) {
        throw new Error("Appointment could not be created.");
      }

      const reservedSlot = await reserveSlot({
        slotId: slot._id.toString(),
        doctorId: doctor._id.toString(),
        appointmentId: appointment._id.toString(),
        session,
      });

      if (!reservedSlot) {
        throw new AppointmentBookingError(
          "This slot has already been booked. Please choose another slot.",
          409
        );
      }

      createdAppointment = appointment;
    });

    if (!createdAppointment) {
      throw new Error("Appointment transaction was not completed.");
    }

    return createdAppointment;
  } catch (error) {
    if (error instanceof AppointmentBookingError) {
      throw error;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AppointmentBookingError(
        "This appointment slot has already been reserved.",
        409
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};
