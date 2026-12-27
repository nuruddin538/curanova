export interface AdminAuditLog {
  _id: string;
  actorId: string;
  actorName?: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  entityName?: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
  createdAt: string;
}

export interface AdminAuditLogFilters {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  entityType?: string;
  actorId?: string;
}

export interface AdminAuditLogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminAuditLogListResponse {
  success: boolean;
  message: string;
  data: {
    logs: AdminAuditLog[];
    filters: {
      actions: string[];
      entityTypes: string[];
    };
    pagination: AdminAuditLogPagination;
  };
}

export interface AdminAuditLogDetailsResponse {
  success: boolean;
  message: string;
  data: {
    log: AdminAuditLog;
  };
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const getAuthToken = async (): Promise<string> => {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const result = (await response.json()) as {
    token?: string;
    data?: { token?: string };
  };

  const token = result.token || result.data?.token;

  if (!token) {
    throw new Error("Unable to retrieve authentication token.");
  }

  return token;
};

const request = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = (await response.json()) as T & {
    success?: boolean;
    message?: string;
  };

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Something went wrong. Please try again."
    );
  }

  return result;
};

export const getAdminAuditLogs = async (
  filters: AdminAuditLogFilters = {}
): Promise<AdminAuditLogListResponse> => {
  const params = new URLSearchParams();

  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.action) params.set("action", filters.action);
  if (filters.entityType) params.set("entityType", filters.entityType);
  if (filters.actorId) params.set("actorId", filters.actorId);

  const query = params.toString();

  return request<AdminAuditLogListResponse>(
    `/api/v1/admin/audit-logs${query ? `?${query}` : ""}`
  );
};

export const getAdminAuditLogDetails = async (
  logId: string
): Promise<AdminAuditLogDetailsResponse> => {
  return request<AdminAuditLogDetailsResponse>(
    `/api/v1/admin/audit-logs/${encodeURIComponent(logId)}`
  );
};
