import { Types, type ClientSession } from "mongoose";

import Slot, { type SlotDocument } from "../../models/slot.model.js";

// ============================================
// Input Types
// ============================================

interface ReserveSlotInput {
  slotId: string;
  doctorId: string;
  appointmentId: string;
  session?: ClientSession;
}

interface ReleaseSlotInput {
  slotId: string;
  appointmentId: string;
  session?: ClientSession;
}

// ============================================
// ObjectId Validation
// ============================================

const validateObjectId = (value: string, fieldName: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(value)) {
    throw new Error(`Invalid ${fieldName}.`);
  }

  return new Types.ObjectId(value);
};

// ============================================
// Reserve Slot
// ============================================

/**
 * Atomically reserve an available slot.
 *
 * Only one request can successfully change an
 * available slot into a booked slot.
 */
export const reserveSlot = async ({
  slotId,
  doctorId,
  appointmentId,
  session,
}: ReserveSlotInput): Promise<SlotDocument | null> => {
  const slotObjectId = validateObjectId(slotId, "slot ID");

  const doctorObjectId = validateObjectId(doctorId, "doctor ID");

  const appointmentObjectId = validateObjectId(appointmentId, "appointment ID");

  const reservedSlot = await Slot.findOneAndUpdate(
    {
      _id: slotObjectId,
      doctorId: doctorObjectId,
      status: "available",
      isActive: true,
    },
    {
      $set: {
        status: "booked",
        appointmentId: appointmentObjectId,
      },
    },
    {
      returnDocument: "after",
      includeResultMetadata: false,
      runValidators: true,
      ...(session ? { session } : {}),
    }
  ).exec();

  return reservedSlot;
};

// ============================================
// Release Slot
// ============================================

/**
 * Release a reserved slot.
 *
 * A slot can only be released by the appointment
 * that currently owns the reservation.
 */
export const releaseSlot = async ({
  slotId,
  appointmentId,
  session,
}: ReleaseSlotInput): Promise<SlotDocument | null> => {
  const slotObjectId = validateObjectId(slotId, "slot ID");

  const appointmentObjectId = validateObjectId(appointmentId, "appointment ID");

  const releasedSlot = await Slot.findOneAndUpdate(
    {
      _id: slotObjectId,
      appointmentId: appointmentObjectId,
      status: "booked",
      isActive: true,
    },
    {
      $set: {
        status: "available",
      },
      $unset: {
        appointmentId: 1,
      },
    },
    {
      returnDocument: "after",
      includeResultMetadata: false,
      runValidators: true,
      ...(session ? { session } : {}),
    }
  ).exec();

  return releasedSlot;
};
