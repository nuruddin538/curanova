export type ApplicationStatus = "pending" | "approved" | "rejected";
export type ApplicationRole = "doctor" | "operator";
export type ApplicationReviewAction = "approve" | "reject";

export interface ApplicationDocument {
  documentType: string;
  documentUrl: string;
}

export interface ApplicationQualification {
  degree: string;
  institution: string;
  passingYear?: number;
}

export interface ApplicationUser {
  _id?: string;
  authUserId?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  role?: string;
  status?: string;
}

export interface AdminDoctorApplication {
  _id: string;
  userId: ApplicationUser | string;
  requestedRole: ApplicationRole;
  status: ApplicationStatus;

  professionalTitle?: string;
  profileImageUrl?: string;
  qualifications?: ApplicationQualification[];
  licenseNumber?: string;
  licenseCountry?: string;
  experienceYears?: number;

  consultationFees?: {
    online?: number;
    inPerson?: number;
  };

  consultationModes?: string[];
  departmentIds?: Array<{ _id: string; name: string; slug?: string }>;
  clinicId?: { _id: string; name: string; slug?: string } | string;
  clinicName?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  clinicRegistrationNumber?: string;

  verificationDocuments?: ApplicationDocument[];
  applicantMessage?: string;
  rejectionReason?: string;

  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminApplicationsResponse {
  success: boolean;
  message: string;
  data: AdminDoctorApplication[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const APPLICATIONS_URL = `${API_BASE_URL}/api/v1/doctor-applications`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to authenticate. Please sign in again.");
  }

  const result = (await response.json()) as {
    token?: string;
    data?: { token?: string };
  };

  const token = result.token ?? result.data?.token;

  if (!token) {
    throw new Error("Authentication token was not returned.");
  }

  return token;
}

async function applicationRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${APPLICATIONS_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = (await response.json().catch(() => null)) as
    | (T & { message?: string; success?: boolean })
    | null;

  if (!response.ok) {
    throw new Error(
      result?.message || `Request failed with status ${response.status}.`
    );
  }

  if (!result) {
    throw new Error("The server returned an invalid response.");
  }

  return result as T;
}

export async function getAdminDoctorApplications(params: {
  page?: number;
  limit?: number;
  status?: ApplicationStatus | "all";
  requestedRole?: ApplicationRole | "all";
}): Promise<AdminApplicationsResponse> {
  const query = new URLSearchParams();

  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 10));

  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }

  if (params.requestedRole && params.requestedRole !== "all") {
    query.set("requestedRole", params.requestedRole);
  }

  return applicationRequest<AdminApplicationsResponse>(`?${query.toString()}`);
}

export async function getAdminDoctorApplication(
  applicationId: string
): Promise<{ success: boolean; data: AdminDoctorApplication }> {
  return applicationRequest(`/${encodeURIComponent(applicationId)}`);
}

export async function reviewAdminDoctorApplication(
  applicationId: string,
  payload: { action: "approve" } | { action: "reject"; rejectionReason: string }
): Promise<{
  success: boolean;
  message: string;
  data: AdminDoctorApplication;
}> {
  return applicationRequest(`/${encodeURIComponent(applicationId)}/review`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
