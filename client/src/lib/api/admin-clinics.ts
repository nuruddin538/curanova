export type AdminClinic = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  address: {
    street: string;
    area?: string;
    city: string;
    district: string;
    postalCode?: string;
    country: string;
  };
  contact: { phone: string; email?: string; website?: string };
  operatorIds: Array<{ _id?: string; name?: string; email?: string } | string>;
  verificationStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  isActive: boolean;
  createdAt?: string;
};

export type ClinicPayload = {
  name: string;
  description: string;
  address: {
    street: string;
    area?: string;
    city: string;
    district: string;
    postalCode?: string;
    country: string;
  };
  contact: { phone: string; email?: string; website?: string };
};

export type ClinicFilters = {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
  verification?: "all" | "pending" | "approved" | "rejected";
};
export type ClinicListResponse = {
  success: boolean;
  data: AdminClinic[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const API_BASE = `${API_URL.replace(/\/$/, "")}/api/v1/admin/clinics`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error("Authentication token could not be retrieved.");
  const result = await response.json();
  const token = result?.token ?? result?.data?.token;
  if (typeof token !== "string" || !token)
    throw new Error("Authentication token is missing.");
  return token;
}

async function clinicRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success === false)
    throw new Error(result?.message || "Clinic request failed.");
  return result as T;
}

export async function getAdminClinics(
  filters: ClinicFilters = {}
): Promise<ClinicListResponse> {
  const params = new URLSearchParams();
  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 10));
  params.set("status", filters.status ?? "all");
  params.set("verification", filters.verification ?? "all");
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  return clinicRequest<ClinicListResponse>(`?${params.toString()}`);
}

export async function createAdminClinic(payload: ClinicPayload) {
  return clinicRequest<{
    success: boolean;
    message: string;
    data: AdminClinic;
  }>("/", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminClinic(
  clinicId: string,
  payload: Partial<ClinicPayload> & {
    isActive?: boolean;
    verificationStatus?: AdminClinic["verificationStatus"];
    rejectionReason?: string;
  }
) {
  return clinicRequest<{
    success: boolean;
    message: string;
    data: AdminClinic;
  }>(`/${encodeURIComponent(clinicId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
