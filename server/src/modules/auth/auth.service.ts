import User from "../../models/user.model.js";
import {
  ACCOUNT_STATUS,
  USER_ROLES,
  type UserRole,
} from "../../config/constants.js";

interface AuthIdentity {
  id: string;
  email: string;
  role: string;
}

export const getOrCreateUserProfile = async (identity: AuthIdentity) => {
  let profile = await User.findOne({
    authUserId: identity.id,
  });

  if (profile) {
    return profile;
  }

  // Public registration must never provision privileged accounts.
  if (identity.role !== USER_ROLES.PATIENT) {
    return null;
  }

  try {
    profile = await User.findOneAndUpdate(
      { authUserId: identity.id },
      {
        $setOnInsert: {
          authUserId: identity.id,
          role: USER_ROLES.PATIENT,
          status: ACCOUNT_STATUS.ACTIVE,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    return profile;
  } catch (error) {
    // Handle concurrent requests that attempt to create the same profile.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return User.findOne({ authUserId: identity.id });
    }

    throw error;
  }
};

export const isValidUserRole = (role: string): role is UserRole => {
  return Object.values(USER_ROLES).includes(role as UserRole);
};
