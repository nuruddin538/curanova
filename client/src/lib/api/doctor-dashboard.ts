const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export interface DoctorDashboardAppointment {
  id: string;
  bookingReference: string;
  appointmentDate: string;
  status: string;
  paymentStatus: string;
  consultationMode: string;
  consultationFee: number;
  currency: string;
  symptoms: string | null;

  patient: {
    id: string;
    name: string;
    email: string | null;
    avatarUrl: string | null;
  } | null;

  slot: {
    date: string;
    startTime: string;
    endTime: string;
    startTimeLabel: string;
    endTimeLabel: string;
  } | null;
}

export interface DoctorDashboardOverview {
  doctor: {
    id: string;
    professionalTitle: string;
  };

  stats: {
    totalAppointments: number;
    todayAppointments: number;
    completedAppointments: number;
    totalPatients: number;
  };

  appointments: DoctorDashboardAppointment[];
}

export async function getDoctorDashboardOverview(): Promise<DoctorDashboardOverview> {
  const tokenResponse = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const tokenResult = await tokenResponse.json().catch(() => null);

  if (!tokenResponse.ok || !tokenResult?.token) {
    throw new Error(
      tokenResult?.message ||
        "Authentication token is unavailable. Please sign in again."
    );
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1/doctor-dashboard/overview`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${tokenResult.token}`,
        Accept: "application/json",
      },
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success || !result?.data) {
    throw new Error(result?.message || "Could not load doctor dashboard data.");
  }

  return result.data as DoctorDashboardOverview;
}
