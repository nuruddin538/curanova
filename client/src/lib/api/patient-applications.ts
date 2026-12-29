export type ApplicationRole = "doctor" | "operator";
export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface PatientApplication {
  _id: string;
  requestedRole: ApplicationRole;
  status: ApplicationStatus;
  professionalTitle?: string;
  licenseNumber?: string;
  experienceYears?: number;
  clinicId?: { _id: string; name: string } | string;
  clinicName?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  applicantMessage?: string;
  rejectionReason?: string;
  verificationDocuments: { documentType: string; documentUrl: string }[];
  createdAt: string;
  reviewedAt?: string;
}

export interface DepartmentOption {
  id: string;
  name: string;
  slug: string;
}

export interface ClinicOption {
  id: string;
  name: string;
  address: string;
  phone: string;
}

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

async function token() {
  const response = await fetch("/api/auth/token", {
    credentials: "include",
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  const value = result?.token ?? result?.data?.token;
  if (!response.ok || typeof value !== "string" || !value)
    throw new Error("Authentication expired. Please sign in again.");
  return value as string;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const authToken = await token();
  const response = await fetch(`${API}/api/v1${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
      ...init.headers,
    },
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success)
    throw new Error(result?.message || `Request failed (${response.status}).`);
  return result as T;
}

export async function getMyApplications() {
  return request<{
    success: boolean;
    message: string;
    data: PatientApplication[];
  }>("/doctor-applications/my");
}

export async function submitRoleApplication(payload: Record<string, unknown>) {
  return request<{
    success: boolean;
    message: string;
    data: PatientApplication;
  }>("/doctor-applications", { method: "POST", body: JSON.stringify(payload) });
}

export async function getApplicationDepartments() {
  return request<{ success: boolean; data: DepartmentOption[] }>(
    "/departments"
  );
}

export async function getApplicationClinics(search = "") {
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  return request<{ success: boolean; data: ClinicOption[] }>(
    `/application-clinics${query.size ? `?${query}` : ""}`
  );
}
