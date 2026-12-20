import { model, models, Schema, type HydratedDocument } from "mongoose";

import { USER_ROLES, ACCOUNT_STATUS } from "../config/constants.js";

// User Profile Interface
export interface IUser {
  authUserId: string;
  role: "admin" | "doctor" | "operator" | "patient";
  status: "active" | "inactive" | "suspended" | "deleted";
  phoneNumber?: string;
  bio?: string;
  avatarUrl?: string;
}

// Mongoose Document Type
export type UserDocument = HydratedDocument<IUser>;

// User Schema
const userSchema = new Schema<IUser>(
  {
    authUserId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },

    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.PATIENT,
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.ACTIVE,
      required: true,
    },

    phoneNumber: {
      type: String,
      trim: true,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    avatarUrl: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "user_profiles",
  }
);

// Database Indexes
userSchema.index({ role: 1, status: 1 });

// Prevent model recompilation
const User = models.User || model<IUser>("User", userSchema);

export default User;
