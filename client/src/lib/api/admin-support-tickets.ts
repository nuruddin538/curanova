export type AdminSupportTicketStatus =
  | "open"
  | "in-progress"
  | "resolved"
  | "closed";

export interface AdminSupportTicketUser {
  _id: string;
  name?: string;
  email?: string;
}

export interface AdminSupportTicket {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: AdminSupportTicketStatus;
  userId?: AdminSupportTicketUser | string | null;
  userRole?: "patient" | "doctor" | "operator" | "admin";
  source?: "contact_page" | "dashboard";
  createdAt: string;
  updatedAt: string;
}

export interface AdminSupportTicketFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface AdminSupportTicketCounts {
  open: number;
  "in-progress": number;
  resolved: number;
  closed: number;
}

export interface AdminSupportTicketsResponse {
  success: boolean;
  message: string;
  data: {
    tickets: AdminSupportTicket[];
    counts: AdminSupportTicketCounts;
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

async function adminSupportTicketRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(
    `${API_URL}/api/v1/admin/support-tickets${path}`,
    {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(result?.message || "Support ticket request failed.");
  }

  return result as T;
}

export async function getAdminSupportTickets(
  filters: AdminSupportTicketFilters = {},
  signal?: AbortSignal
): Promise<AdminSupportTicketsResponse> {
  const params = new URLSearchParams();

  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);

  const query = params.toString();

  return adminSupportTicketRequest(query ? `/?${query}` : "/", { signal });
}

export async function getAdminSupportTicketDetails(ticketId: string): Promise<{
  success: boolean;
  message: string;
  data: AdminSupportTicket;
}> {
  return adminSupportTicketRequest(`/${encodeURIComponent(ticketId)}`);
}

export async function updateAdminSupportTicketStatus(
  ticketId: string,
  status: AdminSupportTicketStatus
): Promise<{
  success: boolean;
  message: string;
  data: AdminSupportTicket;
}> {
  return adminSupportTicketRequest(`/${encodeURIComponent(ticketId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
