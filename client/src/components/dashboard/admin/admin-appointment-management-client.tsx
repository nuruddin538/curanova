"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  getAdminAppointments,
  getAdminAppointmentDetails,
  updateAdminAppointmentStatus,
  type AdminAppointment,
  type AdminAppointmentStatus,
} from "@/lib/api/admin-appointments";

const STATUS_OPTIONS: {
  value: AdminAppointmentStatus;
  label: string;
}[] = [
  { value: "confirmed", label: "Confirm" },
  { value: "in-progress", label: "Start consultation" },
  { value: "completed", label: "Complete" },
  { value: "cancelled", label: "Cancel" },
  { value: "rejected", label: "Reject" },
  { value: "no-show", label: "Mark no-show" },
];

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
  "in-progress": "bg-violet-50 text-violet-700 ring-violet-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  "no-show": "bg-slate-100 text-slate-700 ring-slate-200",
};

const PAYMENT_STYLES: Record<string, string> = {
  unpaid: "bg-slate-100 text-slate-700",
  pending: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-700",
  refunded: "bg-violet-50 text-violet-700",
};

const STATUS_TRANSITIONS: Record<
  AdminAppointmentStatus,
  AdminAppointmentStatus[]
> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["in-progress", "completed", "cancelled", "no-show"],
  "in-progress": ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  rejected: [],
  "no-show": [],
};

function getPatientName(appointment: AdminAppointment): string {
  const patient = appointment.patientId;

  if (typeof patient === "string") {
    return "Patient";
  }

  return patient?.name || patient?.email || "Patient";
}

function getPatientEmail(appointment: AdminAppointment): string {
  const patient = appointment.patientId;

  return typeof patient === "string" ? "" : patient?.email || "";
}

function getDoctorName(appointment: AdminAppointment): string {
  const doctor = appointment.doctorId;

  if (typeof doctor === "string") {
    return "Doctor";
  }

  return doctor?.userId?.name || doctor?.userId?.email || "Doctor";
}

function getDoctorTitle(appointment: AdminAppointment): string {
  const doctor = appointment.doctorId;

  return typeof doctor === "string" ? "" : doctor?.professionalTitle || "";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en-BD", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

function formatCurrency(amount: number, currency = "BDT"): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function canTransition(
  current: AdminAppointmentStatus,
  next: AdminAppointmentStatus
): boolean {
  return STATUS_TRANSITIONS[current].includes(next);
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {status.replaceAll("-", " ")}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
        PAYMENT_STYLES[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}

export default function AdminAppointmentManagementClient() {
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);

  const [selected, setSelected] = useState<AdminAppointment | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [consultationMode, setConsultationMode] = useState("all");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [nextStatus, setNextStatus] = useState<AdminAppointmentStatus | "">("");

  const [reason, setReason] = useState("");

  // ============================================
  // Fetch appointments from user interactions
  // ============================================

  const loadAppointments = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getAdminAppointments({
        page,
        limit: 10,
        search,
        status,
        paymentStatus,
        consultationMode,
      });

      setAppointments(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, consultationMode]);

  // ============================================
  // Effect-based fetching
  // No synchronous state updates before awaiting
  // ============================================

  useEffect(() => {
    let active = true;

    const fetchAppointments = async () => {
      try {
        const result = await getAdminAppointments({
          page,
          limit: 10,
          search,
          status,
          paymentStatus,
          consultationMode,
        });

        if (!active) return;

        setAppointments(result.data);
        setTotal(result.pagination.total);
        setTotalPages(Math.max(1, result.pagination.totalPages));
      } catch (error) {
        if (!active) return;

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load appointments."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchAppointments();

    return () => {
      active = false;
    };
  }, [page, search, status, paymentStatus, consultationMode]);

  // ============================================
  // Search debounce
  // ============================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput]);

  // ============================================
  // Appointment details
  // ============================================

  const openDetails = async (appointmentId: string) => {
    setDetailsLoading(true);
    setSelected(null);
    setNextStatus("");
    setReason("");

    try {
      const result = await getAdminAppointmentDetails(appointmentId);

      setSelected(result.data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load appointment details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // ============================================
  // Update appointment status
  // ============================================

  const handleStatusUpdate = async () => {
    if (!selected || !nextStatus) {
      return;
    }

    if (!canTransition(selected.status, nextStatus)) {
      toast.error("This status transition is not allowed.");
      return;
    }

    if (
      (nextStatus === "cancelled" || nextStatus === "rejected") &&
      !reason.trim()
    ) {
      toast.error("Please provide a reason.");
      return;
    }

    setUpdating(true);

    try {
      const result = await updateAdminAppointmentStatus(
        selected._id,
        nextStatus,
        reason.trim()
      );

      toast.success(result.message || "Appointment updated.");

      setSelected(result.data);
      setNextStatus("");
      setReason("");

      await loadAppointments();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update appointment."
      );
    } finally {
      setUpdating(false);
    }
  };

  const closeDetails = () => {
    if (updating) return;

    setSelected(null);
    setNextStatus("");
    setReason("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor bookings and manage appointment status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAppointments()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Filtered appointments</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {total.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Current page</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {page}{" "}
            <span className="text-base font-medium text-slate-400">
              / {totalPages}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Payment filter</p>
          <p className="mt-2 text-lg font-bold capitalize text-slate-900">
            {paymentStatus === "all" ? "All payments" : paymentStatus}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Consultation filter</p>
          <p className="mt-2 text-lg font-bold capitalize text-slate-900">
            {consultationMode === "all"
              ? "All modes"
              : consultationMode.replace("-", " ")}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search booking reference..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All appointment statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
            <option value="no-show">No show</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All payment statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={consultationMode}
            onChange={(event) => {
              setConsultationMode(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All consultation modes</option>
            <option value="online">Online</option>
            <option value="in-person">In person</option>
          </select>
        </div>
      </div>

      {/* Appointment list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <CalendarDays className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-800">
              No appointments found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Booking</th>
                    <th className="px-5 py-4">Patient</th>
                    <th className="px-5 py-4">Doctor</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {appointments.map((appointment) => (
                    <tr key={appointment._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {appointment.bookingReference}
                        </p>
                        <p className="mt-1 text-xs capitalize text-slate-500">
                          {appointment.consultationMode.replace("-", " ")}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {getPatientName(appointment)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getPatientEmail(appointment)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {getDoctorName(appointment)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getDoctorTitle(appointment)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {formatDate(appointment.appointmentDate)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatTime(appointment.appointmentDate)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="mb-1 font-medium text-slate-800">
                          {formatCurrency(
                            appointment.consultationFee,
                            appointment.currency
                          )}
                        </p>
                        <PaymentBadge status={appointment.paymentStatus} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={appointment.status} />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetails(appointment._id)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                        >
                          <Eye className="h-4 w-4" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {appointments.map((appointment) => (
                <article key={appointment._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">
                        {appointment.bookingReference}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(appointment.appointmentDate)} ·{" "}
                        {formatTime(appointment.appointmentDate)}
                      </p>
                    </div>

                    <StatusBadge status={appointment.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Patient</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {getPatientName(appointment)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Doctor</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {getDoctorName(appointment)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Fee</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {formatCurrency(
                          appointment.consultationFee,
                          appointment.currency
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Payment</p>
                      <div className="mt-1">
                        <PaymentBadge status={appointment.paymentStatus} />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void openDetails(appointment._id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" />
                    View details
                  </button>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Showing {appointments.length} of {total} appointments
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="min-w-20 text-center text-sm font-medium text-slate-700">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Appointment details modal */}
      {(detailsLoading || selected) && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDetails();
            }
          }}
        >
          <section className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            {detailsLoading ? (
              <div className="flex min-h-64 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
              </div>
            ) : selected ? (
              <>
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Appointment details
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {selected.bookingReference}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeDetails}
                    disabled={updating}
                    className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                    aria-label="Close details"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-5 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <PaymentBadge status={selected.paymentStatus} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <UserRound className="h-4 w-4" />
                        Patient
                      </div>
                      <p className="mt-3 font-semibold text-slate-900">
                        {getPatientName(selected)}
                      </p>
                      <p className="mt-1 break-all text-sm text-slate-500">
                        {getPatientEmail(selected) || "No email available"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <UserRound className="h-4 w-4" />
                        Doctor
                      </div>
                      <p className="mt-3 font-semibold text-slate-900">
                        {getDoctorName(selected)}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {getDoctorTitle(selected) || "Doctor"}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Appointment date
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <CalendarDays className="h-4 w-4 text-teal-600" />
                        {formatDate(selected.appointmentDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Appointment time
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <Clock3 className="h-4 w-4 text-teal-600" />
                        {formatTime(selected.appointmentDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Consultation mode
                      </p>
                      <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                        {selected.consultationMode.replace("-", " ")}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Consultation fee
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatCurrency(
                          selected.consultationFee,
                          selected.currency
                        )}
                      </p>
                    </div>
                  </div>

                  {selected.transactionId && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Transaction ID
                      </p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-800">
                        {selected.transactionId}
                      </p>
                    </div>
                  )}

                  {selected.symptoms && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Symptoms
                      </p>
                      <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                        {selected.symptoms}
                      </p>
                    </div>
                  )}

                  {selected.patientNotes && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Patient notes
                      </p>
                      <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                        {selected.patientNotes}
                      </p>
                    </div>
                  )}

                  {selected.cancellationReason && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Cancellation / rejection reason
                      </p>
                      <p className="mt-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                        {selected.cancellationReason}
                      </p>
                    </div>
                  )}

                  {/* Status update */}
                  {STATUS_OPTIONS.some((option) =>
                    canTransition(selected.status, option.value)
                  ) && (
                    <div className="space-y-3 border-t border-slate-100 pt-5">
                      <h3 className="font-semibold text-slate-900">
                        Update appointment status
                      </h3>

                      <select
                        value={nextStatus}
                        onChange={(event) =>
                          setNextStatus(
                            event.target.value as AdminAppointmentStatus | ""
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500"
                      >
                        <option value="">Select a new status</option>

                        {STATUS_OPTIONS.filter((option) =>
                          canTransition(selected.status, option.value)
                        ).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      {(nextStatus === "cancelled" ||
                        nextStatus === "rejected") && (
                        <textarea
                          value={reason}
                          onChange={(event) => setReason(event.target.value)}
                          rows={3}
                          maxLength={1000}
                          placeholder="Enter the reason (required)..."
                          className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500"
                        />
                      )}

                      <button
                        type="button"
                        disabled={
                          updating ||
                          !nextStatus ||
                          ((nextStatus === "cancelled" ||
                            nextStatus === "rejected") &&
                            !reason.trim())
                        }
                        onClick={() => void handleStatusUpdate()}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {updating && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {updating ? "Updating..." : "Update status"}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
