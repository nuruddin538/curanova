import mongoose, {
  Schema,
  Types,
  type HydratedDocument,
  type Model,
} from "mongoose";

export const SLOT_STATUS = {
  AVAILABLE: "available",
  BOOKED: "booked",
  BLOCKED: "blocked",
} as const;

export type SlotStatus = (typeof SLOT_STATUS)[keyof typeof SLOT_STATUS];

export const SLOT_CONSULTATION_MODE = {
  ONLINE: "online",
  IN_PERSON: "in-person",
} as const;

export type SlotConsultationMode =
  (typeof SLOT_CONSULTATION_MODE)[keyof typeof SLOT_CONSULTATION_MODE];

export interface ISlot {
  doctorId: Types.ObjectId;
  clinicId?: Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
  consultationFee: number;
  consultationMode: SlotConsultationMode;
  status: SlotStatus;
  appointmentId?: Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type SlotDocument = HydratedDocument<ISlot>;

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const slotSchema = new Schema<ISlot>(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
      trim: true,
      match: [TIME_REGEX, "Start time must be in HH:mm format."],
    },

    endTime: {
      type: String,
      required: true,
      trim: true,
      match: [TIME_REGEX, "End time must be in HH:mm format."],
    },

    consultationFee: {
      type: Number,
      required: true,
      min: [0, "Consultation fee cannot be negative."],
    },

    consultationMode: {
      type: String,
      enum: Object.values(SLOT_CONSULTATION_MODE),
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(SLOT_STATUS),
      default: SLOT_STATUS.AVAILABLE,
      required: true,
    },

    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "slots",
  }
);

// Unique doctor slot start time
slotSchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  {
    unique: true,
    name: "unique_doctor_slot_start",
  }
);

// Doctor slot search
slotSchema.index({
  doctorId: 1,
  date: 1,
  status: 1,
  isActive: 1,
});

// Clinic slot search
slotSchema.index({
  clinicId: 1,
  date: 1,
  status: 1,
  isActive: 1,
});

// Appointment lookup
slotSchema.index(
  { appointmentId: 1 },
  {
    sparse: true,
    name: "slot_appointment_lookup_index",
  }
);

// Prevent Model Recompilation
const Slot: Model<ISlot> =
  (mongoose.models.Slot as Model<ISlot> | undefined) ??
  mongoose.model<ISlot>("Slot", slotSchema);

export default Slot;
