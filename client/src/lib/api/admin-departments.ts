export type AdminDepartment = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
};

export type DepartmentPayload = {
  name: string;
  description: string;
  icon?: string;
  image?: string;
  sortOrder: number;
};

export type DepartmentFilters = {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
};

export type DepartmentListResponse = {
  success: boolean;
  data: AdminDepartment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const API_BASE = `${API_URL.replace(/\/$/, "")}/api/v1/admin/departments`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Authentication token could not be retrieved.");
  }

  const result = await response.json();

  const token = result?.token ?? result?.data?.token;

  if (typeof token !== "string" || !token) {
    throw new Error("Authentication token is missing.");
  }

  return token;
}

async function departmentRequest<T>(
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

  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || "Department request failed.");
  }

  return result as T;
}

export async function getAdminDepartments(
  filters: DepartmentFilters = {}
): Promise<DepartmentListResponse> {
  const params = new URLSearchParams();

  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 10));
  params.set("status", filters.status ?? "all");

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  return departmentRequest<DepartmentListResponse>(`?${params.toString()}`);
}

export async function createAdminDepartment(
  payload: DepartmentPayload
): Promise<{ success: boolean; message: string; data: AdminDepartment }> {
  return departmentRequest("/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminDepartment(
  departmentId: string,
  payload: Partial<DepartmentPayload> & {
    isActive?: boolean;
  }
): Promise<{ success: boolean; message: string; data: AdminDepartment }> {
  return departmentRequest(`/${encodeURIComponent(departmentId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminDepartment(
  departmentId: string
): Promise<{ success: boolean; message: string }> {
  return departmentRequest(`/${encodeURIComponent(departmentId)}`, {
    method: "DELETE",
  });
}
