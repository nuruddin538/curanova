const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "").replace(
  /\/api\/v1$/i,
  ""
);

const ANALYTICS_API_URL = `${API_BASE_URL}/api/v1/analytics/operator`;

export interface OperatorMonthlyAnalytics {
  year: number;
  month: number;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
}

export interface OperatorAnalytics {
  doctor: {
    id: string;
    professionalTitle: string;
  };
  revenue: {
    totalRevenue: number;
    currency: string;
    paidAppointments: number;
  };
  appointments: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
  };
  monthlyVolume: {
    period: string;
    timezone: string;
    data: OperatorMonthlyAnalytics[];
  };
  ratings: {
    averageRating: number;
    totalReviews: number;
  };
  generatedAt: string;
}

interface AnalyticsApiResponse {
  success: boolean;
  message?: string;
  data?: OperatorAnalytics;
}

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

export async function getOperatorAnalytics(): Promise<OperatorAnalytics> {
  const token = await getAuthToken();

  const response = await fetch(ANALYTICS_API_URL, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  let result: AnalyticsApiResponse;

  try {
    result = (await response.json()) as AnalyticsApiResponse;
  } catch {
    throw new Error("The server returned an invalid analytics response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || `Unable to load analytics (${response.status}).`
    );
  }

  if (!result.data) {
    throw new Error("Analytics data is missing from the server response.");
  }

  return result.data;
}
