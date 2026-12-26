export type AdminUserRole = "patient" | "doctor" | "operator" | "admin";
export type AdminUserStatus = "active" | "suspended";

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  phoneNumber?: string;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUserDetails extends AdminUser {
  bio?: string;
}

export interface AdminUsersResponse {
  success: boolean;
  data: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const ADMIN_USERS_URL = `${API_URL}/api/v1/admin/users`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to authenticate. Please sign in again.");
  }

  const result = await response.json();
  const token = result?.token ?? result?.data?.token;

  if (typeof token !== "string" || !token) {
    throw new Error("Authentication token was not returned.");
  }

  return token;
}

async function adminUserRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${ADMIN_USERS_URL}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || "Admin user request failed.");
  }

  return result as T;
}

export async function getAdminUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}): Promise<AdminUsersResponse> {
  const query = new URLSearchParams();

  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 10));

  if (params.search) query.set("search", params.search);
  if (params.role && params.role !== "all") {
    query.set("role", params.role);
  }
  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }

  return adminUserRequest<AdminUsersResponse>(`?${query.toString()}`);
}

export async function getAdminUserDetails(
  userId: string
): Promise<{ success: boolean; data: AdminUserDetails }> {
  return adminUserRequest(`/` + encodeURIComponent(userId));
}

export async function updateAdminUserStatus(
  userId: string,
  status: AdminUserStatus
): Promise<{ success: boolean; message: string }> {
  return adminUserRequest(`/${encodeURIComponent(userId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function updateAdminUserRole(
  userId: string,
  role: Exclude<AdminUserRole, "admin">
): Promise<{ success: boolean; message: string }> {
  return adminUserRequest(`/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}
