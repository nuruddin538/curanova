import { authClient } from "../auth.client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export interface AdminOverviewStats {
  totalUsers: number;
  totalPatients: number;
  totalDoctors: number;
  verifiedDoctors: number;
  pendingDoctorApplications: number;
  activeAppointments: number;
  totalAppointments: number;
  totalRevenueMinor: number;
  successfulPayments: number;
  pendingPayments: number;
}

export interface SpecialtyStat {
  name: string;
  doctors: number;
  appointments: number;
}

export interface RevenuePoint {
  label: string;
  revenueMinor: number;
}

export interface RecentTransaction {
  id: string;
  transactionId: string;
  patientName: string;
  amountMinor: number;
  provider: "sslcommerz" | "bkash";
  status:
    | "initiated"
    | "pending"
    | "paid"
    | "failed"
    | "cancelled"
    | "refunded";
  createdAt: string;
}

export interface AdminOverviewData {
  stats: AdminOverviewStats;
  topSpecialties: SpecialtyStat[];
  revenueTrend: RevenuePoint[];
  recentTransactions: RecentTransaction[];
  generatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/**
 * Retrieves a JWKS-verifiable JWT from Better Auth.
 */
async function getAuthToken(): Promise<string> {
  const { data, error } = await authClient.token();

  if (error) {
    throw new Error(
      error.message || "Unable to retrieve your authentication token."
    );
  }

  const token = data?.token;

  if (!token) {
    throw new Error("Authentication token was not returned.");
  }

  return token;
}

/**
 * Fetches administrator overview analytics from the backend.
 */
export async function getAdminOverview(): Promise<AdminOverviewData> {
  const token = await getAuthToken();

  const response = await fetch(`${API_URL}/api/v1/admin/overview`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<AdminOverviewData> | null;

  if (!response.ok || !result?.success || !result.data) {
    throw new Error(
      result?.message || "Failed to load administrator analytics."
    );
  }

  return result.data;
}
