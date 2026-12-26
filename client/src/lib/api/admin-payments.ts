export type AdminPaymentStatus =
  | "initiated"
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export type AdminPaymentProvider = "sslcommerz" | "bkash";

export interface AdminPaymentPatient {
  _id: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export interface AdminPaymentAppointment {
  _id: string;
  bookingReference?: string;
  appointmentDate?: string;
  status?: string;
  paymentStatus?: string;
  consultationMode?: "online" | "in-person";
  consultationFee?: number;
  currency?: string;
  symptoms?: string;
  patientNotes?: string;
}

export interface AdminPayment {
  _id: string;
  appointmentId: AdminPaymentAppointment | string;
  patientId: AdminPaymentPatient | string;
  provider: AdminPaymentProvider;
  tranId: string;
  valId?: string;
  amountMinor: number;
  currency: "BDT";
  status: AdminPaymentStatus;
  receiptNumber?: string;
  paidAt?: string;
  failedAt?: string;
  cancelledAt?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPaymentFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  provider?: string;
}

export interface AdminPaymentsResponse {
  success: boolean;
  message: string;
  data: {
    payments: AdminPayment[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve authentication token.");
  }

  const result = await response.json();

  const token =
    typeof result.token === "string"
      ? result.token
      : typeof result.data?.token === "string"
      ? result.data.token
      : null;

  if (!token) {
    throw new Error("Authentication token was not returned.");
  }

  return token;
}

async function adminPaymentRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${API_URL}/api/v1/admin/payments${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(result?.message || "Payment request failed.");
  }

  return result as T;
}

export async function getAdminPayments(
  filters: AdminPaymentFilters = {}
): Promise<AdminPaymentsResponse> {
  const params = new URLSearchParams();

  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.provider) params.set("provider", filters.provider);

  const query = params.toString();

  return adminPaymentRequest<AdminPaymentsResponse>(query ? `/?${query}` : "/");
}

export async function getAdminPaymentDetails(paymentId: string): Promise<{
  success: boolean;
  message: string;
  data: AdminPayment;
}> {
  return adminPaymentRequest(`/ ${paymentId}`.replace("/ ", "/"));
}
