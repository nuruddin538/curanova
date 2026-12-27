"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  UserRound,
  AlertCircle,
} from "lucide-react";

import { authClient } from "@/lib/auth.client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Profile {
  id: string;
  email: string;
  role: string;
  phoneNumber: string;
  bio: string;
  avatarUrl: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface AuthSession {
  user?: {
    id: string;
    name?: string | null;
    email?: string;
    image?: string | null;
  };
}

interface ProfileData {
  session: AuthSession;
  profile: Profile;
}

const emptyProfile: Profile = {
  id: "",
  email: "",
  role: "patient",
  phoneNumber: "",
  bio: "",
  avatarUrl: "",
};

const getInitials = (name: string) => {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
};

const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result;

      if (typeof result !== "string") {
        reject(new Error("Unable to read the selected image."));
        return;
      }

      const base64 = result.split(",")[1];

      if (!base64) {
        reject(new Error("Invalid image file."));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error("Failed to read the selected image."));
    };

    reader.readAsDataURL(file);
  });
};

export default function ProfilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [name, setName] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [authError, setAuthError] = useState(false);

  // Get the current authentication access token.
  const getAccessToken = useCallback(async (): Promise<string> => {
    const response = await fetch("/api/auth/token", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    const result = (await response.json()) as {
      token?: string;
    };

    if (!response.ok || !result.token) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    return result.token;
  }, []);

  // Reusable authenticated API request.
  const authenticatedRequest = useCallback(
    async <T,>(
      path: string,
      options: RequestInit = {}
    ): Promise<ApiResponse<T>> => {
      const token = await getAccessToken();

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
        cache: "no-store",
      });

      const result = (await response.json()) as ApiResponse<T>;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Something went wrong.");
      }

      return result;
    },
    [getAccessToken]
  );

  // Fetch profile data without updating React state.
  const fetchProfileData =
    useCallback(async (): Promise<ProfileData | null> => {
      const sessionResult = await authClient.getSession();

      const session = sessionResult.data as AuthSession | null;

      if (!session?.user) {
        return null;
      }

      const result = await authenticatedRequest<
        Omit<Profile, "id"> & { id: string }
      >("/api/v1/user-profile/me");

      return {
        session,
        profile: {
          ...emptyProfile,
          ...result.data,
        },
      };
    }, [authenticatedRequest]);

  // Apply fetched profile data to component state.
  const applyProfileData = useCallback((data: ProfileData) => {
    setAuthError(false);
    setName(data.session.user?.name || "");
    setProfile(data.profile);

    setAvatarPreview(data.profile.avatarUrl || data.session.user?.image || "");
  }, []);

  // Initial profile loading.
  useEffect(() => {
    let cancelled = false;

    fetchProfileData()
      .then((data) => {
        if (cancelled) return;

        if (!data) {
          setAuthError(true);
          return;
        }

        applyProfileData(data);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load your profile."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchProfileData, applyProfileData]);

  // Reload profile data. Used by Reset Changes.
  const loadProfile = useCallback(async () => {
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const data = await fetchProfileData();

      if (!data) {
        setAuthError(true);
        return;
      }

      applyProfileData(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load your profile."
      );
    }
  }, [fetchProfileData, applyProfileData]);

  // Avatar upload handler.
  const handleAvatarSelection = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setErrorMessage("");
    setSuccessMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("Please select a JPEG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Image size must not exceed 5 MB.");
      return;
    }

    setIsUploading(true);

    try {
      const image = await readFileAsBase64(file);

      const result = await authenticatedRequest<{
        avatarUrl: string;
      }>("/api/v1/user-profile/avatar", {
        method: "POST",
        body: JSON.stringify({
          image,
          mimeType: file.type,
        }),
      });

      setProfile((previous) => ({
        ...previous,
        avatarUrl: result.data.avatarUrl,
      }));

      setAvatarPreview(result.data.avatarUrl);

      setSuccessMessage("Profile picture uploaded successfully.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to upload your profile picture."
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Save profile information.
  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const nameResult = await authClient.updateUser({
        name: name.trim(),
      });

      if (nameResult.error) {
        throw new Error(
          nameResult.error.message || "Unable to update your name."
        );
      }

      const result = await authenticatedRequest<
        Omit<Profile, "id"> & { id: string }
      >("/api/v1/user-profile/me", {
        method: "PATCH",
        body: JSON.stringify({
          phoneNumber: profile.phoneNumber,
          bio: profile.bio,
        }),
      });

      setProfile((previous) => ({
        ...previous,
        ...result.data,
      }));

      setSuccessMessage("Your profile has been updated successfully.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save your profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Loading state.
  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f7faf8] px-5">
        <div className="text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-emerald-700" />

          <p className="mt-4 text-sm text-slate-600">Loading your profile...</p>
        </div>
      </main>
    );
  }

  // Authentication error state.
  if (authError) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f7faf8] px-5">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto h-12 w-12 text-emerald-700" />

          <h1 className="mt-5 text-2xl font-semibold text-slate-900">
            Sign in required
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-600">
            Please sign in to view and manage your CuraNova profile.
          </p>

          <Link
            href="/login"
            className="mt-6 inline-flex rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white transition hover:bg-emerald-800"
          >
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  // Profile page.
  return (
    <main className="min-h-screen bg-[#f7faf8] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-9">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <div className="mt-6">
            <span className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Account Settings
            </span>

            <h1 className="mt-3 font-serif text-3xl text-slate-900 sm:text-4xl">
              My Profile
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Manage your personal information and keep your CuraNova account up
              to date.
            </p>
          </div>
        </div>

        <div className="grid gap-7 lg:grid-cols-[0.75fr_1.25fr]">
          {/* Profile summary */}
          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
            <div className="flex flex-col items-center text-center">
              {/* Avatar */}
              <div className="relative">
                <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-emerald-50 bg-emerald-100 text-3xl font-bold text-emerald-800">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Profile avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(name)
                  )}
                </div>

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload profile picture"
                  className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {isUploading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Camera size={18} />
                  )}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelection}
                className="hidden"
              />

              <h2 className="mt-5 text-xl font-semibold text-slate-900">
                {name || "Your Name"}
              </h2>

              <p className="mt-1 break-all text-sm text-slate-500">
                {profile.email}
              </p>

              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold capitalize text-emerald-800">
                <ShieldCheck size={15} />
                {profile.role} Account
              </span>

              <p className="mt-5 text-xs leading-6 text-slate-500">
                JPEG, PNG, or WebP. Maximum image size: 5 MB.
              </p>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
              >
                <Camera size={17} />
                {isUploading ? "Uploading..." : "Change Photo"}
              </button>
            </div>

            {/* Account information */}
            <div className="mt-8 border-t border-slate-100 pt-6">
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <Mail size={17} className="text-emerald-700" />
                <span className="break-all">{profile.email}</span>
              </div>

              <div className="mt-4 flex items-center gap-3 text-sm text-slate-600">
                <UserRound size={17} className="text-emerald-700" />
                <span className="capitalize">{profile.role}</span>
              </div>
            </div>
          </aside>

          {/* Edit form */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
            <div className="border-b border-slate-100 pb-6">
              <h2 className="text-xl font-semibold text-slate-900">
                Personal Information
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Update your name and contact information.
              </p>
            </div>

            {/* Success message */}
            {successMessage && (
              <div
                role="status"
                className="mt-6 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <p>{successMessage}</p>
              </div>
            )}

            {/* Error message */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p>{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleSave} className="mt-7 space-y-6">
              {/* Full name */}
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="profile-email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>

                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Your email address is managed by your authentication account.
                </p>
              </div>

              {/* Phone number */}
              <div>
                <label
                  htmlFor="profile-phone"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Phone Number
                </label>

                <input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  value={profile.phoneNumber}
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      phoneNumber: event.target.value,
                    }))
                  }
                  placeholder="+880 1XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              {/* Bio */}
              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  About Me
                </label>

                <textarea
                  id="profile-bio"
                  rows={6}
                  maxLength={1000}
                  value={profile.bio}
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      bio: event.target.value,
                    }))
                  }
                  placeholder="Tell us a little about yourself..."
                  className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm leading-7 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                />

                <p className="mt-2 text-right text-xs text-slate-400">
                  {profile.bio.length}/1000 characters
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => void loadProfile()}
                  disabled={isSaving || isUploading}
                  className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Reset Changes
                </button>

                <button
                  type="submit"
                  disabled={isSaving || isUploading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
