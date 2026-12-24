"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useSession } from "@/lib/auth.client";
import { getCurrentUser, type AuthUser } from "@/lib/services/auth.service";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  refreshUser: () => Promise<AuthUser | null>;
}

interface AuthProviderProps {
  children: ReactNode;
}

interface ProfileState {
  sessionUserId: string;
  user: AuthUser | null;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: AuthProviderProps) {
  const { data: session, isPending } = useSession();

  const sessionUserId = session?.user?.id;

  const [profileState, setProfileState] = useState<ProfileState | null>(null);

  /**
   * Fetch the authenticated user's backend profile.
   */
  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    if (!sessionUserId) {
      return null;
    }

    try {
      const currentUser = await getCurrentUser();

      setProfileState({
        sessionUserId,
        user: currentUser,
        error: null,
      });

      return currentUser;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to retrieve your account information.";

      setProfileState({
        sessionUserId,
        user: null,
        error: message,
      });

      return null;
    }
  }, [sessionUserId]);

  /**
   * Synchronize the backend profile with the Better Auth session.
   */
  useEffect(() => {
    if (isPending || !sessionUserId) {
      return;
    }

    let cancelled = false;

    const loadProfile = async () => {
      try {
        const currentUser = await getCurrentUser();

        if (!cancelled) {
          setProfileState({
            sessionUserId,
            user: currentUser,
            error: null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setProfileState({
            sessionUserId,
            user: null,
            error:
              err instanceof Error
                ? err.message
                : "Unable to retrieve your account information.",
          });
        }
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [isPending, sessionUserId]);

  /**
   * Never expose profile data belonging to an old session.
   */
  const isCurrentProfile = Boolean(
    sessionUserId && profileState?.sessionUserId === sessionUserId
  );

  const user = isCurrentProfile ? profileState?.user ?? null : null;

  const error = isCurrentProfile ? profileState?.error ?? null : null;

  const isLoading = isPending || (Boolean(sessionUserId) && !isCurrentProfile);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: Boolean(sessionUserId && user),
    error,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Access authentication state from any client component.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
