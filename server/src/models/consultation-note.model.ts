import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IConsultationNote {
  appointmentId: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  title: string;
  content: string;
  attachments: {
    url: string;
    fileName: string;
    mimeType: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    mimeType: {
      type: String,
      required: true,
      enum: ["application/pdf", "image/jpeg", "image/png"],
    },
  },
  { _id: false }
);

const consultationNoteSchema = new Schema<IConsultationNote>(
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
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20000,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
  },
  {
    collection: "consultation_notes",
    timestamps: true,
    versionKey: false,
  }
);

consultationNoteSchema.index({ appointmentId: 1, createdAt: -1 });
consultationNoteSchema.index({ patientId: 1, createdAt: -1 });
consultationNoteSchema.index({ doctorId: 1, createdAt: -1 });

const ConsultationNote: Model<IConsultationNote> =
  mongoose.models.ConsultationNote ??
  mongoose.model<IConsultationNote>("ConsultationNote", consultationNoteSchema);

export default ConsultationNote;
