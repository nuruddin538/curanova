export type AdminAppointmentStatus =
  | "pending"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled"
  | "rejected"
  | "no-show";

export type AdminAppointmentPaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface AdminAppointmentUser {
  _id: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

export interface AdminAppointmentDoctor {
  _id: string;
  professionalTitle?: string;
  experienceYears?: number;
  qualifications?: string[];
  licenseNumber?: string;
  consultationFees?: number;
  consultationModes?: string[];
  userId?: AdminAppointmentUser;
}

export interface AdminAppointment {
  _id: string;
  bookingReference: string;
  patientId: AdminAppointmentUser | string;
  doctorId: AdminAppointmentDoctor | string;
  clinicId?: Record<string, unknown> | string;
  slotId: string;
  appointmentDate: string;
  consultationMode: "online" | "in-person";
  consultationFee: number;
  currency: "BDT";
  status: AdminAppointmentStatus;
  paymentStatus: AdminAppointmentPaymentStatus;
  paymentId?: Record<string, unknown> | string;
  transactionId?: string;
  symptoms?: string;
  patientNotes?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  confirmedAt?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAppointmentsResponse {
  success: boolean;
  data: AdminAppointment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminAppointmentDetailsResponse {
  success: boolean;
  data: AdminAppointment;
}

export interface AdminAppointmentFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  paymentStatus?: string;
  consultationMode?: string;
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const APPOINTMENTS_URL = `${API_BASE_URL}/api/v1/admin/appointments`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const result = await response.json();

  const token = result?.token ?? result?.data?.token;

  if (typeof token !== "string" || !token) {
    throw new Error("Unable to retrieve your authentication token.");
  }

  return token;
}

async function appointmentRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${APPOINTMENTS_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || "Unable to process the appointment request."
    );
  }

  return result as T;
}

export async function getAdminAppointments(
  filters: AdminAppointmentFilters = {}
): Promise<AdminAppointmentsResponse> {
  const params = new URLSearchParams();

  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.paymentStatus) {
    params.set("paymentStatus", filters.paymentStatus);
  }
  if (filters.consultationMode) {
    params.set("consultationMode", filters.consultationMode);
  }

  const query = params.toString();

  return appointmentRequest<AdminAppointmentsResponse>(
    query ? `?${query}` : ""
  );
}

export async function getAdminAppointmentDetails(
  appointmentId: string
): Promise<AdminAppointmentDetailsResponse> {
  return appointmentRequest<AdminAppointmentDetailsResponse>(
    `/${encodeURIComponent(appointmentId)}`
  );
}

export async function updateAdminAppointmentStatus(
  appointmentId: string,
  status: AdminAppointmentStatus,
  reason?: string
): Promise<{ success: boolean; message: string; data: AdminAppointment }> {
  return appointmentRequest(`/${encodeURIComponent(appointmentId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, reason }),
  });
}
