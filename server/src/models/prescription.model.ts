import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IPrescription {
  appointmentId: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  diagnosis: string;
  medicines: {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
  }[];
  advice?: string;
  followUpDate?: Date;
  issuedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const medicineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    dosage: { type: String, required: true, trim: true, maxlength: 100 },
    frequency: { type: String, required: true, trim: true, maxlength: 100 },
    duration: { type: String, required: true, trim: true, maxlength: 100 },
    instructions: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const prescriptionSchema = new Schema<IPrescription>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      immutable: true,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      immutable: true,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
      immutable: true,
    },
    medicines: {
      type: [medicineSchema],
      required: true,
      validate: {
        validator: (value: unknown[]) => value.length > 0 && value.length <= 30,
        message: "A prescription must contain 1 to 30 medicines.",
      },
      immutable: true,
    },
    advice: {
      type: String,
      trim: true,
      maxlength: 5000,
      immutable: true,
    },
    followUpDate: { type: Date, immutable: true },
    issuedAt: { type: Date, default: Date.now, immutable: true },
  },
  {
    collection: "prescriptions",
    timestamps: true,
    versionKey: false,
  }
);

prescriptionSchema.index({ appointmentId: 1, issuedAt: -1 });
prescriptionSchema.index({ patientId: 1, issuedAt: -1 });
prescriptionSchema.index({ doctorId: 1, issuedAt: -1 });

const Prescription: Model<IPrescription> =
  mongoose.models.Prescription ??
  mongoose.model<IPrescription>("Prescription", prescriptionSchema);

export default Prescription;
