"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  LifeBuoy,
  Mail,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  getAdminSupportTicketDetails,
  getAdminSupportTickets,
  updateAdminSupportTicketStatus,
  type AdminSupportTicket,
  type AdminSupportTicketCounts,
  type AdminSupportTicketStatus,
} from "@/lib/api/admin-support-tickets";

const STATUS_OPTIONS: AdminSupportTicketStatus[] = [
  "open",
  "in-progress",
  "resolved",
  "closed",
];

const EMPTY_COUNTS: AdminSupportTicketCounts = {
  open: 0,
  "in-progress": 0,
  resolved: 0,
  closed: 0,
};

const STATUS_STYLES: Record<AdminSupportTicketStatus, string> = {
  open: "bg-blue-100 text-blue-800",
  "in-progress": "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-100 text-slate-700",
};

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getTicketUser(ticket: AdminSupportTicket) {
  return ticket.userId && typeof ticket.userId !== "string"
    ? ticket.userId
    : null;
}

function StatusBadge({ status }: { status: AdminSupportTicketStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

function TicketDetailsModal({
  ticket,
  onClose,
  onStatusChange,
  updating,
}: {
  ticket: AdminSupportTicket;
  onClose: () => void;
  onStatusChange: (
    ticketId: string,
    status: AdminSupportTicketStatus
  ) => Promise<void>;
  updating: boolean;
}) {
  const [nextStatus, setNextStatus] = useState<AdminSupportTicketStatus>(
    ticket.status
  );

  const user = getTicketUser(ticket);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-ticket-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <div>
            <h2
              id="support-ticket-details-title"
              className="text-lg font-bold text-slate-900"
            >
              Support ticket
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Submitted {formatDate(ticket.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={ticket.status} />
            <span className="text-xs text-slate-500">
              Ticket ID: {ticket._id}
            </span>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Subject
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              {ticket.subject}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Contact name</p>
              <p className="mt-1 font-semibold text-slate-800">{ticket.name}</p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Email address</p>
              <a
                href={`mailto:${ticket.email}`}
                className="mt-1 inline-flex max-w-full items-center gap-2 break-all font-semibold text-blue-700 hover:underline"
              >
                <Mail size={15} />
                {ticket.email}
              </a>
            </div>

            {user && (
              <div className="rounded-xl border border-slate-200 p-4 sm:col-span-2">
                <p className="text-xs text-slate-500">Linked account</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {user.name || "Registered user"}
                </p>
                <p className="text-sm text-slate-500">{user.email || "—"}</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Message
            </p>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {ticket.message}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Created at</p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(ticket.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Last updated</p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(ticket.updatedAt)}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <label
              htmlFor="ticket-status"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Update ticket status
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                id="ticket-status"
                value={nextStatus}
                onChange={(event) =>
                  setNextStatus(event.target.value as AdminSupportTicketStatus)
                }
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={updating || nextStatus === ticket.status}
                onClick={() => void onStatusChange(ticket._id, nextStatus)}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updating ? "Updating..." : "Save status"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminSupportTicketManagementClient() {
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [counts, setCounts] = useState<AdminSupportTicketCounts>(EMPTY_COUNTS);

  const [selectedTicket, setSelectedTicket] =
    useState<AdminSupportTicket | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const loadTickets = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const result = await getAdminSupportTickets(
          {
            page,
            limit: 10,
            search: search.trim(),
            status,
          },
          signal
        );

        if (signal?.aborted) return;

        setTickets(result.data.tickets);
        setCounts(result.data.counts);
        setTotal(result.data.pagination.total);
        setTotalPages(Math.max(1, result.data.pagination.totalPages));
      } catch (err) {
        if (signal?.aborted) return;

        const message =
          err instanceof Error
            ? err.message
            : "Unable to load support tickets.";

        setError(message);
        setTickets([]);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, search, status]
  );

  useEffect(() => {
    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      void loadTickets(controller.signal);
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [loadTickets]);

  const handleViewDetails = async (ticketId: string) => {
    try {
      const result = await getAdminSupportTicketDetails(ticketId);

      setSelectedTicket(result.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load ticket details."
      );
    }
  };

  const handleStatusChange = async (
    ticketId: string,
    nextStatus: AdminSupportTicketStatus
  ) => {
    setUpdating(true);

    try {
      const result = await updateAdminSupportTicketStatus(ticketId, nextStatus);

      setSelectedTicket(result.data);

      toast.success("Ticket status updated successfully.");

      await loadTickets();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update ticket status."
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleRefresh = () => {
    void loadTickets();
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
  };

  const hasFilters = Boolean(search || status);

  const statCards = [
    {
      label: "Open",
      value: counts.open,
      icon: LifeBuoy,
      style: "bg-blue-50 text-blue-700",
    },
    {
      label: "In progress",
      value: counts["in-progress"],
      icon: Clock3,
      style: "bg-amber-50 text-amber-700",
    },
    {
      label: "Resolved",
      value: counts.resolved,
      icon: CheckCircle2,
      style: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Closed",
      value: counts.closed,
      icon: CheckCircle2,
      style: "bg-slate-100 text-slate-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Support tickets
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review customer messages and manage support requests.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-500">
                  {card.label}
                </p>
                <span className={`rounded-xl p-2 ${card.style}`}>
                  <Icon size={19} />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {card.value.toLocaleString("en-BD")}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, subject or message..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">All support tickets</h2>
            <p className="mt-1 text-xs text-slate-500">
              Newest submissions appear first.
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {total.toLocaleString("en-BD")} tickets
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center">
            <RefreshCw className="animate-spin text-blue-600" size={25} />
          </div>
        ) : error ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 px-5 text-center">
            <AlertCircle className="text-red-500" size={28} />
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center">
            <LifeBuoy size={30} className="text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              No support tickets found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Subject</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Submitted</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {tickets.map((ticket) => (
                    <tr key={ticket._id} className="hover:bg-slate-50/70">
                      <td className="max-w-64 px-5 py-4">
                        <p className="truncate font-semibold text-slate-800">
                          {ticket.subject}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {ticket.message}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {ticket.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {ticket.email}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold capitalize text-teal-700">
                          {ticket.userRole
                            ? `${ticket.userRole} · dashboard`
                            : "Public contact form"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={ticket.status} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDate(ticket.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleViewDetails(ticket._id)}
                          aria-label="View support ticket"
                          className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {tickets.map((ticket) => (
                <div key={ticket._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-slate-900">
                        {ticket.subject}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {ticket.name} · {ticket.email}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold capitalize text-teal-700">
                        {ticket.userRole
                          ? `${ticket.userRole} · dashboard`
                          : "Public contact form"}
                      </p>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </div>

                  <p className="line-clamp-2 break-words text-sm text-slate-600">
                    {ticket.message}
                  </p>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {formatDate(ticket.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleViewDetails(ticket._id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Eye size={15} />
                      View details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && !error && totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft size={15} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedTicket && (
        <TicketDetailsModal
          key={selectedTicket._id}
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onStatusChange={handleStatusChange}
          updating={updating}
        />
      )}
    </div>
  );
}
