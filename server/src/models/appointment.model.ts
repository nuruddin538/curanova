import mongoose, { type HydratedDocument, type Model } from "mongoose";

// ============================================
// Appointment Status
// ============================================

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

// ============================================
// Payment Status
// ============================================

export const APPOINTMENT_PAYMENT_STATUS = {
  UNPAID: "unpaid",
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
} as const;

export type AppointmentPaymentStatus =
  (typeof APPOINTMENT_PAYMENT_STATUS)[keyof typeof APPOINTMENT_PAYMENT_STATUS];

// ============================================
// Consultation Mode
// ============================================

export const APPOINTMENT_CONSULTATION_MODE = {
  ONLINE: "online",
  IN_PERSON: "in-person",
} as const;

export type AppointmentConsultationMode =
  (typeof APPOINTMENT_CONSULTATION_MODE)[keyof typeof APPOINTMENT_CONSULTATION_MODE];

// ============================================
// Appointment Interface
// ============================================

export interface IAppointment {
  bookingReference: string;

  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  clinicId?: mongoose.Types.ObjectId;
  slotId: mongoose.Types.ObjectId;

  appointmentDate: Date;

  consultationMode: AppointmentConsultationMode;

  consultationFee: number;
  currency: "BDT";

  status: AppointmentStatus;
  paymentStatus: AppointmentPaymentStatus;

  paymentId?: mongoose.Types.ObjectId;
  transactionId?: string;

  symptoms?: string;
  patientNotes?: string;

  cancellationReason?: string;
  cancelledBy?: mongoose.Types.ObjectId;
  cancelledAt?: Date;

  confirmedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type AppointmentDocument = HydratedDocument<IAppointment>;

// ============================================
// Appointment Schema
// ============================================

const appointmentSchema = new mongoose.Schema<IAppointment>(
  {
    bookingReference: {
      type: mongoose.Schema.Types.String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clinic",
    },

    slotId: {
      type: mongoose.Schema.Types.ObjectId,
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
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
    },

    transactionId: {
      type: String,
      trim: true,
      maxlength: 150,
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
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    cancelledAt: Date,
    confirmedAt: Date,
    startedAt: Date,
    completedAt: Date,
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "appointments",
  }
);

// ============================================
// Database Indexes
// ============================================

// Unique booking reference
appointmentSchema.index(
  { bookingReference: 1 },
  {
    unique: true,
    name: "unique_appointment_booking_reference",
  }
);

// Patient appointment history
appointmentSchema.index(
  { patientId: 1, appointmentDate: -1 },
  {
    name: "patient_appointment_history_index",
  }
);

// Doctor appointment schedule
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, status: 1 },
  {
    name: "doctor_appointment_schedule_index",
  }
);

// Clinic appointment lookup
appointmentSchema.index(
  { clinicId: 1, appointmentDate: 1 },
  {
    name: "clinic_appointment_lookup_index",
  }
);

// Prevent multiple active appointments for the same slot
appointmentSchema.index(
  { slotId: 1 },
  {
    unique: true,
    name: "unique_active_appointment_per_slot",
    partialFilterExpression: {
      status: {
        $in: [
          APPOINTMENT_STATUS.PENDING,
          APPOINTMENT_STATUS.CONFIRMED,
          APPOINTMENT_STATUS.IN_PROGRESS,
        ],
      },
    },
  }
);

// Payment history lookup
appointmentSchema.index(
  { paymentStatus: 1, createdAt: -1 },
  {
    name: "appointment_payment_history_index",
  }
);

// ============================================
// Prevent Model Recompilation
// ============================================

const Appointment: Model<IAppointment> =
  (mongoose.models.Appointment as Model<IAppointment> | undefined) ??
  mongoose.model<IAppointment>("Appointment", appointmentSchema);

export default Appointment;
