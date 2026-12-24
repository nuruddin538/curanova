import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

import {
  USER_ROLES,
  ACCOUNT_STATUS,
  type UserRole,
  type AccountStatus,
} from "../config/constants.js";

export interface IUser {
  authUserId: string;

  // Synced from Better Auth
  name?: string;
  email?: string;

  role: UserRole;
  status: AccountStatus;

  phoneNumber?: string;
  bio?: string;
  avatarUrl?: string;

  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    authUserId: {
      type: String,
      required: true,
      trim: true,
    },

    name: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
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
      maxlength: 20,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "user_profiles",
  }
);

// Unique Better Auth user reference
userSchema.index(
  { authUserId: 1 },
  {
    unique: true,
    name: "unique_auth_user_id",
  }
);

// Role and account status lookup
userSchema.index(
  { role: 1, status: 1 },
  {
    name: "role_status_index",
  }
);

// Prevent model recompilation
const User: Model<IUser> =
  (mongoose.models.User as Model<IUser> | undefined) ??
  mongoose.model<IUser>("User", userSchema);

export default User;
