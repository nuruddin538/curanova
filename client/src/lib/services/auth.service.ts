import { apiRequest } from "./api";

export type UserRole = "admin" | "doctor" | "operator" | "patient";

export interface AuthUser {
  id: string;
  profileId: string;
  email: string;
  role: UserRole;
}

export interface CurrentUserResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
  };
}

/**
 * Retrieve the currently authenticated user's backend profile.
 *
 * The backend MongoDB user_profiles collection is the
 * authoritative source for the user's role.
 */
let currentUserRequest: Promise<AuthUser> | null = null;
let cachedCurrentUser: { user: AuthUser; expiresAt: number } | null = null;

/**
 * Retrieve the current profile while deduplicating simultaneous calls.
 * A short cache prevents React Strict Mode / Fast Refresh from immediately
 * issuing the same /auth/me request more than once.
 */
export const getCurrentUser = async (): Promise<AuthUser> => {
  if (cachedCurrentUser && cachedCurrentUser.expiresAt > Date.now()) {
    return cachedCurrentUser.user;
  }

  if (currentUserRequest) return currentUserRequest;

  currentUserRequest = (async () => {
    const response = await apiRequest<CurrentUserResponse>("/auth/me", {
      method: "GET",
      authenticated: true,
      cache: "no-store",
    });

    if (!response.success || !response.data?.user) {
      throw new Error(
        response.message || "Unable to retrieve authenticated user."
      );
    }

    const user = response.data.user;

    if (
      !user.id ||
      !user.profileId ||
      !user.email ||
      !["admin", "doctor", "operator", "patient"].includes(user.role)
    ) {
      throw new Error("Invalid authenticated user profile received.");
    }

    cachedCurrentUser = { user, expiresAt: Date.now() + 10_000 };
    return user;
  })();

  try {
    return await currentUserRequest;
  } finally {
    currentUserRequest = null;
  }
};
