import mongoose, { Schema, type Types } from "mongoose";

export type SupportTicketStatus =
  | "open"
  | "in-progress"
  | "resolved"
  | "closed";

export interface ISupportTicket {
  name: string;
  email: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  userId?: Types.ObjectId;
  userRole?: "patient" | "doctor" | "operator" | "admin";
  source?: "contact_page" | "dashboard";
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    status: {
      type: String,
      enum: ["open", "in-progress", "resolved", "closed"],
      default: "open",
      index: true,
    },

    userRole: {
      type: String,
      enum: ["patient", "doctor", "operator", "admin"],
      required: false,
      index: true,
    },

    source: {
      type: String,
      enum: ["contact_page", "dashboard"],
      default: "contact_page",
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "support_tickets",
  }
);

supportTicketSchema.index({ createdAt: -1 });
supportTicketSchema.index({ email: 1, createdAt: -1 });

const SupportTicket =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", supportTicketSchema);

export default SupportTicket;
