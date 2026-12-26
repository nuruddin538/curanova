import mongoose, { Schema, type Types } from "mongoose";

export interface IAuditLog {
  actorId: Types.ObjectId;
  actorName?: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId | string;
  entityName?: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    actorName: {
      type: String,
      trim: true,
    },
    actorEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    entityId: {
      type: Schema.Types.Mixed,
    },
    entityName: {
      type: String,
      trim: true,
    },
    before: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    after: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    reason: {
      type: String,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    collection: "audit_logs",
    versionKey: false,
    strict: false,
    timestamps: false,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

const AuditLog =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", auditLogSchema);

export default AuditLog;
