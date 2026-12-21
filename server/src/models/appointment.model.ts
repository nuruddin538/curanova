import { model, models, Schema, Types, type HydratedDocument } from "mongoose";

// Appointment status
export const APPOINTMENT_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  IN_PROGRESS: "in-progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  REJECTED: "rejected",
  NO_SHOW: "no-show",
} as const;

export type AppointmentStatus =
  (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];

// Payment status
export const APPOINTMENT_PAYMENT_STATUS = {
  UNPAID: "unpaid",
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
} as const;

export type AppointmentPaymentStatus =
  (typeof APPOINTMENT_PAYMENT_STATUS)[keyof typeof APPOINTMENT_PAYMENT_STATUS];

// Consultation mode
export const APPOINTMENT_CONSULTATION_MODE = {
  ONLINE: "online",
  IN_PERSON: "in-person",
} as const;

export type AppointmentConsultationMode =
  (typeof APPOINTMENT_CONSULTATION_MODE)[keyof typeof APPOINTMENT_CONSULTATION_MODE];

// Appointment interface
export interface IAppointment {
  bookingReference: string;

  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  clinicId?: Types.ObjectId;
  slotId: Types.ObjectId;

  appointmentDate: Date;

  consultationMode: AppointmentConsultationMode;

  consultationFee: number;
  currency: "BDT";

  status: AppointmentStatus;
  paymentStatus: AppointmentPaymentStatus;

  paymentId?: Types.ObjectId;
  transactionId?: string;

  symptoms?: string;
  patientNotes?: string;

  cancellationReason?: string;
  cancelledBy?: Types.ObjectId;
  cancelledAt?: Date;

  confirmedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export type AppointmentDocument = HydratedDocument<IAppointment>;

// Appointment Schema
const appointmentSchema = new Schema<IAppointment>(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    // Patient reference
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Doctor reference
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    // Clinic reference (optional)
    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
    },

    // Consultation slot reference
    slotId: {
      type: Schema.Types.ObjectId,
      ref: "Slot",
      required: true,
    },

    appointmentDate: {
      type: Date,
      required: true,
    },

    consultationMode: {
      type: String,
      enum: Object.values(APPOINTMENT_CONSULTATION_MODE),
      required: true,
    },

    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      enum: ["BDT"],
      default: "BDT",
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.PENDING,
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: Object.values(APPOINTMENT_PAYMENT_STATUS),
      default: APPOINTMENT_PAYMENT_STATUS.UNPAID,
      required: true,
    },

    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
    },

    transactionId: {
      type: String,
      trim: true,
    },

    symptoms: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    patientNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    cancelledAt: {
      type: Date,
    },

    confirmedAt: {
      type: Date,
    },

    startedAt: {
      type: Date,
    },

    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "appointments",
  }
);

// Patient appointment history
appointmentSchema.index({
  patientId: 1,
  appointmentDate: -1,
});

// Doctor appointment schedule
appointmentSchema.index({
  doctorId: 1,
  appointmentDate: 1,
  status: 1,
});

// Clinic appointment lookup
appointmentSchema.index({
  clinicId: 1,
  appointmentDate: 1,
});

// Slot lookup
appointmentSchema.index({
  slotId: 1,
  status: 1,
});

// Payment history lookup
appointmentSchema.index({
  paymentStatus: 1,
  createdAt: -1,
});

// Prevent model recompilation
const Appointment =
  models.Appointment || model<IAppointment>("Appointment", appointmentSchema);

export default Appointment;
