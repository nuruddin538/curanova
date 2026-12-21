import { Types, type ClientSession, type HydratedDocument } from "mongoose";

import Slot, { type ISlot } from "../../models/slot.model.js";

export type SlotDocument = HydratedDocument<ISlot>;

/**
 * Atomically reserve an available slot.
 */
export const reserveSlot = async ({
  slotId,
  doctorId,
  appointmentId,
  session,
}: {
  slotId: string;
  doctorId: string;
  appointmentId: string;
  session?: ClientSession;
}): Promise<SlotDocument | null> => {
  if (
    !Types.ObjectId.isValid(slotId) ||
    !Types.ObjectId.isValid(doctorId) ||
    !Types.ObjectId.isValid(appointmentId)
  ) {
    throw new Error("Invalid slot, doctor, or appointment ID.");
  }

  const slot = await Slot.findOneAndUpdate(
    {
      _id: new Types.ObjectId(slotId),
      doctorId: new Types.ObjectId(doctorId),
      status: "available",
      isActive: true,
    },
    {
      $set: {
        status: "booked",
        appointmentId: new Types.ObjectId(appointmentId),
      },
    },
    {
      new: true,
      runValidators: true,
      ...(session ? { session } : {}),
    }
  ).exec();

  return slot;
};

/**
 * Release a reserved slot.
 */
export const releaseSlot = async ({
  slotId,
  appointmentId,
  session,
}: {
  slotId: string;
  appointmentId: string;
  session?: ClientSession;
}): Promise<SlotDocument | null> => {
  if (
    !Types.ObjectId.isValid(slotId) ||
    !Types.ObjectId.isValid(appointmentId)
  ) {
    throw new Error("Invalid slot or appointment ID.");
  }

  const slot = await Slot.findOneAndUpdate(
    {
      _id: new Types.ObjectId(slotId),
      appointmentId: new Types.ObjectId(appointmentId),
      status: "booked",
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
      new: true,
      runValidators: true,
      ...(session ? { session } : {}),
    }
  ).exec();

  return slot;
};
