export interface SavedSpecialistDoctor {
  id: string;
  name: string;
  avatarUrl: string | null;
  professionalTitle: string;
  experienceYears: number;
  consultationFees: { online: number; inPerson: number };
  consultationModes: ("online" | "in-person")[];
  averageRating: number;
  totalReviews: number;
  isAcceptingPatients: boolean;
  verificationStatus: string;
  departments: { _id: string; name: string; slug: string }[];
}

export interface SavedSpecialistItem {
  savedId: string;
  savedAt: string;
  doctor: SavedSpecialistDoctor;
}

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const BASE = `${API_ORIGIN}/api/v1/patient-dashboard/saved-specialists`;

async function getToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error("Your session has expired. Please sign in again.");
  const result = await response.json();
  const token = result?.token ?? result?.data?.token;
  if (typeof token !== "string" || !token)
    throw new Error("Authentication token is missing.");
  return token;
}

async function request<T>(path: string, method = "GET"): Promise<T> {
  const token = await getToken();
  const response = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "Unable to update saved specialists.");
  }
  return result.data as T;
}

export const getSavedSpecialists = () => request<SavedSpecialistItem[]>("");
export const getSavedSpecialistIds = () => request<string[]>("/ids");
export const saveSpecialist = (doctorId: string) =>
  request<unknown>(`/${encodeURIComponent(doctorId)}`, "PUT");
export const removeSavedSpecialist = (doctorId: string) =>
  request<unknown>(`/${encodeURIComponent(doctorId)}`, "DELETE");
