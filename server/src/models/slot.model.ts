import { model, models, Schema, Types, type Model } from "mongoose";

// Slot interface
export interface ISlot {
  doctorId: Types.ObjectId;
  clinicId?: Types.ObjectId;

  date: Date;
  startTime: string;
  endTime: string;

  consultationFee: number;
  consultationMode: "online" | "in-person";

  status: "available" | "booked" | "blocked";

  appointmentId?: Types.ObjectId;

  isActive: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

// Slot schema
const slotSchema = new Schema<ISlot>(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },

    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
      required: false,
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
      trim: true,
    },

    endTime: {
      type: String,
      required: true,
      trim: true,
    },

    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },

    consultationMode: {
      type: String,
      enum: ["online", "in-person"],
      required: true,
    },

    status: {
      type: String,
      enum: ["available", "booked", "blocked"],
      default: "available",
      required: true,
    },

    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate starting times for the same doctor and date.
// Store date normalized to the start of the day.
slotSchema.index(
  {
    doctorId: 1,
    date: 1,
    startTime: 1,
  },
  {
    unique: true,
    name: "unique_doctor_slot_start",
  }
);

// Optimize doctor slot searches
slotSchema.index({
  doctorId: 1,
  date: 1,
  status: 1,
  isActive: 1,
});

// Optimize clinic slot searches
slotSchema.index({
  clinicId: 1,
  date: 1,
  status: 1,
});

// Explicitly define the Mongoose Model type
const Slot: Model<ISlot> =
  (models.Slot as Model<ISlot> | undefined) ?? model<ISlot>("Slot", slotSchema);

export default Slot;
