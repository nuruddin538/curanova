import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { env } from "../config/env.js";
import {
  ACCOUNT_STATUS,
  USER_ROLES,
  type UserRole,
} from "../config/constants.js";
import User from "../models/user.model.js";

export interface AuthenticatedUser {
  id: string;
  profileId: string;
  email: string;
  role: UserRole;
}

const authBaseUrl = env.BETTER_AUTH_URL ?? env.CLIENT_URL;

const JWKS = createRemoteJWKSet(new URL("/api/auth/jwks", authBaseUrl));

/**
 * Authenticate requests using Better Auth JWT.
 *
 * MongoDB user_profiles is the authoritative source
 * for account status and user roles.
 */
export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;

  // 1. Validate Authorization header
  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authentication required. Please provide a Bearer token.",
    });
    return;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Access token is missing.",
    });
    return;
  }

  let authUserId: string;
  let email: string;

  // 2. Verify Better Auth JWT
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: authBaseUrl,
      audience: authBaseUrl,
      algorithms: ["EdDSA"],
    });

    if (
      typeof payload.id !== "string" ||
      !payload.id.trim() ||
      typeof payload.email !== "string" ||
      !payload.email.trim()
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token payload.",
      });
      return;
    }

    authUserId = payload.id;
    email = payload.email;
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token.",
    });
    return;
  }

  // 3. Find or safely provision the backend user profile
  try {
    const profile = await User.findOneAndUpdate(
      { authUserId },
      {
        $setOnInsert: {
          authUserId,
          role: USER_ROLES.PATIENT,
          status: ACCOUNT_STATUS.ACTIVE,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
        runValidators: true,
      }
    ).select("_id authUserId role status");

    if (!profile) {
      res.status(403).json({
        success: false,
        message: "User profile could not be found or created.",
      });
      return;
    }

    // 4. Verify account status
    if (profile.status !== ACCOUNT_STATUS.ACTIVE) {
      res.status(403).json({
        success: false,
        message: "Your account is not active. Please contact support.",
      });
      return;
    }

    // 5. Verify the database role
    const validRoles: readonly string[] = Object.values(USER_ROLES);

    if (!validRoles.includes(profile.role)) {
      res.status(403).json({
        success: false,
        message: "Your account has an invalid role.",
      });
      return;
    }

    // 6. Attach authoritative user information
    res.locals.authUser = {
      id: authUserId,
      profileId: profile._id.toString(),
      email,
      role: profile.role as UserRole,
    } satisfies AuthenticatedUser;

    next();
  } catch (error) {
    next(error);
  }
};
