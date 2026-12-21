import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { env } from "../config/env.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

// Better Auth JWKS public key endpoint
const authBaseUrl = env.BETTER_AUTH_URL ?? env.CLIENT_URL;

const JWKS = createRemoteJWKSet(new URL("/api/auth/jwks", authBaseUrl));

/**
 * Verify Better Auth JWT.
 * Attach authenticated user information to res.locals.
 */
export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;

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

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: authBaseUrl,
      audience: authBaseUrl,
      algorithms: ["EdDSA"],
    });

    const { id, email, role } = payload;

    if (
      typeof id !== "string" ||
      typeof email !== "string" ||
      typeof role !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token payload.",
      });
      return;
    }

    res.locals.authUser = {
      id,
      email,
      role,
    } satisfies AuthenticatedUser;

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token.",
    });
  }
};
