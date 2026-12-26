import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IAttendance {
  appointmentId: Types.ObjectId;
  doctorId: Types.ObjectId;
  patientId: Types.ObjectId;
  attendance: "present" | "absent";
  markedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      unique: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    attendance: {
      type: String,
      enum: ["present", "absent"],
      required: true,
    },
    markedAt: { type: Date, default: Date.now },
  },
  {
    collection: "appointment_attendance",
    timestamps: true,
    versionKey: false,
  }
);

attendanceSchema.index({ doctorId: 1, markedAt: -1 });

const Attendance: Model<IAttendance> =
  mongoose.models.Attendance ??
  mongoose.model<IAttendance>("Attendance", attendanceSchema);

export default Attendance;
