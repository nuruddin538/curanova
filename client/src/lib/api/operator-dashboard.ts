/* -------------------------------------------------------------------------- */
/*                         OPERATOR DASHBOARD API                            */
/* -------------------------------------------------------------------------- */

// Normalize API URL to prevent duplicate /api/v1 prefixes.
const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "").replace(
  /\/api\/v1$/i,
  ""
);

const OPERATOR_API_URL = `${API_BASE_URL}/api/v1/operator-dashboard`;

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export type ConsultationMode = "online" | "in-person";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled"
  | "rejected"
  | "no-show";

export type SlotStatus = "available" | "booked" | "blocked";

export type AttendanceStatus = "present" | "absent";

export interface OperatorDoctor {
  id: string;
  professionalTitle: string;
  experienceYears: number;
  isAcceptingPatients: boolean;
}

export interface OperatorStatistics {
  upcomingAppointments: number;
  totalSlots: number;
  totalAppointments: number;
}

export interface OperatorOverview {
  operator: { id: string; name: string; email: string };
  clinics: number;
  statistics: OperatorStatistics & { totalDoctors: number };
}

export interface OperatorDoctorSummary {
  _id: string;
  professionalTitle?: string;
}

export interface OperatorSlot {
  _id: string;
  doctorId: string | OperatorDoctorSummary;
  clinicId: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  consultationMode: ConsultationMode;
  status: SlotStatus;
  isActive: boolean;
  appointmentId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateOperatorSlotPayload {
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  consultationMode: ConsultationMode;
  clinicId: string;
}

export interface UpdateOperatorSlotPayload {
  startTime?: string;
  endTime?: string;
  consultationFee?: number;
  consultationMode?: ConsultationMode;
  isActive?: boolean;
  status?: "available" | "blocked";
}

export interface OperatorPatient {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  avatarUrl?: string;
  bio?: string;
}

export interface OperatorClinic {
  _id: string;
  name: string;
  address?:
    | {
        [key: string]: unknown;
      }
    | string;
}

export interface OperatorAppointmentSlot {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface OperatorAppointment {
  _id: string;
  bookingReference?: string;
  patientId: OperatorPatient | string;
  doctorId: string | OperatorDoctorSummary;
  clinicId?: OperatorClinic | string;
  slotId?: OperatorAppointmentSlot | string;
  appointmentDate: string;
  consultationMode: ConsultationMode;
  consultationFee: number;
  currency: string;
  status: AppointmentStatus;
  paymentStatus?: string;
  symptoms?: string;
  patientNotes?: string;
  attendance?: AttendanceStatus | null;
  createdAt?: string;
}

export interface OperatorQueueResponse {
  data: OperatorAppointment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface OperatorAttendance {
  _id: string;
  appointmentId: string;
  attendance: AttendanceStatus;
  markedAt: string;
}

export interface PrescriptionMedicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface CreatePrescriptionPayload {
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  advice?: string;
  followUpDate?: string;
}

export interface OperatorPrescription {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  advice?: string;
  followUpDate?: string;
  issuedAt: string;
  createdAt?: string;
}

export interface ConsultationNoteAttachment {
  url: string;
  fileName: string;
  mimeType: "application/pdf" | "image/jpeg" | "image/png";
}

export interface CreateConsultationNotePayload {
  title: string;
  content: string;
  attachments?: ConsultationNoteAttachment[];
}

export interface OperatorConsultationNote {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  title: string;
  content: string;
  attachments: ConsultationNoteAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface OperatorAppointmentDetails {
  appointment: OperatorAppointment;
  attendance: OperatorAttendance | null;
  prescriptions: OperatorPrescription[];
  consultationNotes: OperatorConsultationNote[];
}

export interface OperatorAnalytics {
  appointments: {
    total: number;
    completed: number;
    pending: number;
    cancelled: number;
  };
  earnings: {
    totalRevenueMinor: number;
    totalRevenue: number;
    currency: string;
    totalPayments: number;
  };
  feedback: {
    averageRating: number;
    totalReviews: number;
  };
  monthlyAppointments: {
    _id: {
      year: number;
      month: number;
    };
    total: number;
    completed: number;
  }[];
}

interface QueueApiResponse {
  success: boolean;
  data: OperatorAppointment[];
  pagination: OperatorQueueResponse["pagination"];
}

/* -------------------------------------------------------------------------- */
/*                              AUTHENTICATION                                */
/* -------------------------------------------------------------------------- */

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
  };

  if (!result.token) {
    throw new Error("Authentication token is missing.");
  }

  return result.token;
}

/* -------------------------------------------------------------------------- */
/*                              REQUEST HANDLER                               */
/* -------------------------------------------------------------------------- */

async function operatorDashboardRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${OPERATOR_API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  const apiResponse = result as {
    success?: boolean;
    message?: string;
    data?: T;
  };

  if (!response.ok || apiResponse.success === false) {
    throw new Error(
      apiResponse.message || `Request failed (${response.status}).`
    );
  }

  return apiResponse.data as T;
}

function buildQueryString(
  params: Record<string, string | number | undefined>
): string {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

/* -------------------------------------------------------------------------- */
/*                                  OVERVIEW                                  */
/* -------------------------------------------------------------------------- */

export async function getOperatorOverview(): Promise<OperatorOverview> {
  return operatorDashboardRequest<OperatorOverview>("/overview");
}

/* -------------------------------------------------------------------------- */
/*                              SCHEDULE & SLOTS                              */
/* -------------------------------------------------------------------------- */

export async function getOperatorSlots(params?: {
  date?: string;
  doctorId?: string;
  from?: string;
  to?: string;
  clinicId?: string;
}): Promise<OperatorSlot[]> {
  const query = buildQueryString(params ?? {});

  return operatorDashboardRequest<OperatorSlot[]>(`/slots${query}`);
}

export async function createOperatorSlot(
  payload: CreateOperatorSlotPayload
): Promise<OperatorSlot> {
  return operatorDashboardRequest<OperatorSlot>("/slots", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateOperatorSlot(
  slotId: string,
  payload: UpdateOperatorSlotPayload
): Promise<OperatorSlot> {
  return operatorDashboardRequest<OperatorSlot>(`/slots/${slotId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function removeOperatorSlot(slotId: string): Promise<void> {
  await operatorDashboardRequest<unknown>(`/slots/${slotId}`, {
    method: "DELETE",
  });
}

/* -------------------------------------------------------------------------- */
/*                               PATIENT QUEUE                                */
/* -------------------------------------------------------------------------- */

export async function getOperatorQueue(params?: {
  page?: number;
  limit?: number;
  date?: string;
  status?: AppointmentStatus;
  clinicId?: string;
}): Promise<OperatorQueueResponse> {
  const query = buildQueryString(params ?? {});
  const requestedPage = params?.page ?? 1;
  const requestedLimit = params?.limit ?? 10;

  // Some backend versions return data as a direct array, while others
  // return a nested { data, pagination } object. Support both shapes.
  const response = await operatorDashboardRequest<
    QueueApiResponse | OperatorAppointment[]
  >(`/queue${query}`);

  if (Array.isArray(response)) {
    return {
      data: response,
      pagination: {
        page: requestedPage,
        limit: requestedLimit,
        total: response.length,
        totalPages: response.length > 0 ? 1 : 0,
      },
    };
  }

  const data = Array.isArray(response?.data) ? response.data : [];
  const pagination = response?.pagination;

  return {
    data,
    pagination: {
      page: pagination?.page ?? requestedPage,
      limit: pagination?.limit ?? requestedLimit,
      total: pagination?.total ?? data.length,
      totalPages: pagination?.totalPages ?? (data.length > 0 ? 1 : 0),
    },
  };
}

export async function getOperatorAppointmentDetails(
  appointmentId: string
): Promise<OperatorAppointmentDetails> {
  return operatorDashboardRequest<OperatorAppointmentDetails>(
    `/appointments/${appointmentId}`
  );
}

/* -------------------------------------------------------------------------- */
/*                          ATTENDANCE & PROGRESS                             */
/* -------------------------------------------------------------------------- */

export async function updateOperatorAttendance(
  appointmentId: string,
  attendance: AttendanceStatus
): Promise<OperatorAttendance> {
  return operatorDashboardRequest<OperatorAttendance>(
    `/appointments/${appointmentId}/attendance`,
    {
      method: "PATCH",
      body: JSON.stringify({ attendance }),
    }
  );
}

export async function updateOperatorAppointmentProgress(
  appointmentId: string,
  status: "in-progress" | "completed"
): Promise<OperatorAppointment> {
  return operatorDashboardRequest<OperatorAppointment>(
    `/appointments/${appointmentId}/progress`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

/* -------------------------------------------------------------------------- */
/*                                PRESCRIPTION                                */
/* -------------------------------------------------------------------------- */

export async function createOperatorPrescription(
  appointmentId: string,
  payload: CreatePrescriptionPayload
): Promise<OperatorPrescription> {
  return operatorDashboardRequest<OperatorPrescription>(
    `/appointments/${appointmentId}/prescriptions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

/* -------------------------------------------------------------------------- */
/*                            CONSULTATION NOTES                              */
/* -------------------------------------------------------------------------- */

export async function createOperatorConsultationNote(
  appointmentId: string,
  payload: CreateConsultationNotePayload
): Promise<OperatorConsultationNote> {
  return operatorDashboardRequest<OperatorConsultationNote>(
    `/appointments/${appointmentId}/notes`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

/* -------------------------------------------------------------------------- */
/*                             ANALYTICS & EARNINGS                           */
/* -------------------------------------------------------------------------- */

export async function getOperatorAnalytics(
  clinicId?: string
): Promise<OperatorAnalytics> {
  const query = buildQueryString({ clinicId });

  return operatorDashboardRequest<OperatorAnalytics>(`/analytics${query}`);
}
