import mongoose, { Schema, type HydratedDocument } from "mongoose";

import { USER_ROLES, ACCOUNT_STATUS } from "../config/constants.js";

export interface IUser {
  authUserId: string;

  role: "admin" | "doctor" | "operator" | "patient";

  status: "active" | "inactive" | "suspended" | "deleted";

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

userSchema.index(
  { authUserId: 1 },
  {
    unique: true,
    name: "unique_auth_user_id",
  }
);

userSchema.index(
  { role: 1, status: 1 },
  {
    name: "role_status_index",
  }
);

const ExistingUserModel = mongoose.models.User as
  | mongoose.Model<IUser>
  | undefined;

const User: mongoose.Model<IUser> =
  ExistingUserModel ?? mongoose.model<IUser>("User", userSchema);

export default User;
