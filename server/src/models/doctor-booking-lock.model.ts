import mongoose, { Schema, Types } from "mongoose";

export interface DoctorBookingLockDocument {
  doctorId: Types.ObjectId;
  date: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const doctorBookingLockSchema = new Schema<DoctorBookingLockDocument>(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    version: {
      type: Number,
      default: 0,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "doctor_booking_locks",
  }
);

doctorBookingLockSchema.index(
  { doctorId: 1, date: 1 },
  {
    unique: true,
    name: "unique_doctor_booking_lock_per_day",
  }
);

const DoctorBookingLock =
  mongoose.models.DoctorBookingLock ||
  mongoose.model<DoctorBookingLockDocument>(
    "DoctorBookingLock",
    doctorBookingLockSchema
  );

export default DoctorBookingLock;
