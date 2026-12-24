const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured.");
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: Pagination;
}

export interface PatientAppointment {
  id: string;
  bookingReference: string;
  appointmentDate: string;
  status:
    | "pending"
    | "confirmed"
    | "in-progress"
    | "completed"
    | "cancelled"
    | "rejected"
    | "no-show";
  paymentStatus: string;
  consultationMode: "online" | "in-person";
  consultationFee: number;
  currency: string;
  doctor: {
    id: string;
    name: string;
    image: string | null;
    professionalTitle: string;
    departmentIds: unknown[];
    averageRating: number;
  } | null;
  slot: {
    date: string;
    startTime: string;
    endTime: string;
  } | null;
  createdAt: string;
}

export interface PatientPayment {
  id: string;
  transactionId: string;
  provider: string;
  amountMinor: number;
  currency: string;
  status:
    | "initiated"
    | "pending"
    | "paid"
    | "failed"
    | "cancelled"
    | "refunded";
  receiptNumber: string | null;
  paidAt: string | null;
  createdAt: string;
  appointment: {
    id: string;
    bookingReference: string;
    appointmentDate: string;
    consultationMode: string;
  } | null;
}

export interface PaymentReceipt {
  receiptNumber: string;
  transactionId: string;
  provider: string;
  amountMinor: number;
  currency: string;
  status: string;
  paidAt: string | null;
  createdAt: string;
  patient: {
    name: string;
    email: string;
  };
  appointment: {
    bookingReference: string;
    appointmentDate: string;
    consultationMode: string;
    consultationFee: number;
    doctorName: string;
    doctorTitle: string;
  } | null;
}

interface RequestOptions {
  method?: "GET" | "PATCH";
  body?: unknown;
}

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Authentication token could not be retrieved.");
  }

  const result: { token?: string } = await response.json();

  if (!result.token) {
    throw new Error("Authentication token is missing.");
  }

  return result.token;
}

async function patientDashboardRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const token = await getAuthToken();

  const response = await fetch(
    `${API_BASE_URL}/api/v1/patient-dashboard${endpoint}`,
    {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "Patient dashboard request failed.");
  }

  return result as ApiResponse<T>;
}

export async function getMyAppointments(page = 1, limit = 10) {
  return patientDashboardRequest<PatientAppointment[]>(
    `/appointments?page=${page}&limit=${limit}`
  );
}

export async function cancelMyAppointment(appointmentId: string) {
  return patientDashboardRequest<{
    id: string;
    bookingReference: string;
    status: string;
    cancelledAt: string;
  }>(`/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
    method: "PATCH",
  });
}

export async function getMyPayments(page = 1, limit = 10) {
  return patientDashboardRequest<PatientPayment[]>(
    `/payments?page=${page}&limit=${limit}`
  );
}

export async function getMyPaymentReceipt(paymentId: string) {
  return patientDashboardRequest<PaymentReceipt>(
    `/payments/${encodeURIComponent(paymentId)}/receipt`
  );
}
