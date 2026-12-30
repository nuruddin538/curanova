import { apiRequest } from "@/lib/services/api";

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
      hasNextPage?: boolean;
      hasPreviousPage?: boolean;
    };
  };
}

interface TicketEnvelope {
  success: boolean;
  message: string;
  data: { ticket: AdminSupportTicket };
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
  const endpoint = `/admin/support-tickets/${query ? `?${query}` : ""}`;
  return apiRequest<AdminSupportTicketsResponse>(endpoint, {
    method: "GET",
    signal,
  });
}

export async function getAdminSupportTicketDetails(ticketId: string): Promise<{
  success: boolean;
  message: string;
  data: AdminSupportTicket;
}> {
  const result = await apiRequest<TicketEnvelope>(
    `/admin/support-tickets/${encodeURIComponent(ticketId)}`,
    { method: "GET" }
  );
  return {
    success: result.success,
    message: result.message,
    data: result.data.ticket,
  };
}

export async function updateAdminSupportTicketStatus(
  ticketId: string,
  status: AdminSupportTicketStatus
): Promise<{ success: boolean; message: string; data: AdminSupportTicket }> {
  const result = await apiRequest<TicketEnvelope>(
    `/admin/support-tickets/${encodeURIComponent(ticketId)}/status`,
    { method: "PATCH", body: { status } }
  );
  return {
    success: result.success,
    message: result.message,
    data: result.data.ticket,
  };
}
