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
export const getCurrentUser = async (): Promise<AuthUser> => {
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

  return user;
};
