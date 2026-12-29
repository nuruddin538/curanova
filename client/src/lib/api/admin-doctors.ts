export type DoctorVerificationStatus = "pending" | "approved" | "rejected";
export type DoctorAccountStatus =
  | "active"
  | "inactive"
  | "suspended"
  | "deleted";

export interface AdminDoctor {
  _id: string;
  userId: {
    _id: string;
    name?: string;
    email?: string;
    phoneNumber?: string;
    avatarUrl?: string;
    status?: DoctorAccountStatus;
    role?: string;
  };
  professionalTitle: string;
  licenseNumber: string;
  licenseCountry: string;
  experienceYears: number;
  qualifications: {
    degree: string;
    institution: string;
    passingYear?: number;
  }[];
  verificationDocuments: {
    documentType: string;
    documentUrl: string;
    uploadedAt: string;
  }[];
  verificationStatus: DoctorVerificationStatus;
  isSpecialistVerified: boolean;
  isAcceptingPatients: boolean;
  averageRating: number;
  totalReviews: number;
  createdAt: string;
}

export interface AdminDoctorDetails extends AdminDoctor {
  departmentIds: { _id: string; name: string }[];
  clinicIds: { _id: string; name: string }[];
  rejectionReason?: string;
  reviewedAt?: string;
}

export interface AdminDoctorListResponse {
  success: boolean;
  data: AdminDoctor[];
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

const ADMIN_DOCTOR_URL = `${API_BASE_URL}/api/v1/admin/doctors`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve authentication token.");
  }

  const result = (await response.json()) as { token?: string };

  if (!result.token) {
    throw new Error("Authentication token is missing.");
  }

  return result.token;
}

async function adminDoctorRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${ADMIN_DOCTOR_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = (await response.json()) as T & {
    success?: boolean;
    message?: string;
  };

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Admin doctor request failed.");
  }

  return result;
}

export async function getAdminDoctors(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: DoctorVerificationStatus | "";
}): Promise<AdminDoctorListResponse> {
  const query = new URLSearchParams();

  query.set("page", String(params?.page ?? 1));
  query.set("limit", String(params?.limit ?? 10));

  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);

  return adminDoctorRequest<AdminDoctorListResponse>(`?${query.toString()}`);
}

export async function getAdminDoctorDetails(
  doctorId: string
): Promise<{ success: boolean; data: AdminDoctorDetails }> {
  return adminDoctorRequest(`/` + encodeURIComponent(doctorId));
}

export async function updateSpecialistVerification(
  doctorId: string,
  isSpecialistVerified: boolean
) {
  return adminDoctorRequest(
    `/${encodeURIComponent(doctorId)}/specialist-verification`,
    {
      method: "PATCH",
      body: JSON.stringify({ isSpecialistVerified }),
    }
  );
}

export async function updateDoctorAccountStatus(
  doctorId: string,
  status: "active" | "suspended"
) {
  return adminDoctorRequest(`/${encodeURIComponent(doctorId)}/account-status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function updateDoctorBookingStatus(
  doctorId: string,
  isAcceptingPatients: boolean
) {
  return adminDoctorRequest(`/${encodeURIComponent(doctorId)}/booking-status`, {
    method: "PATCH",
    body: JSON.stringify({ isAcceptingPatients }),
  });
}
