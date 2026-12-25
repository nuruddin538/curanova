"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Stethoscope,
  UserRound,
} from "lucide-react";

import {
  getOperatorQueue,
  type AppointmentStatus,
  type OperatorAppointment,
  type OperatorQueueResponse,
} from "@/lib/api/operator-dashboard";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: {
  label: string;
  value: AppointmentStatus | "all";
}[] = [
  { label: "All statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "In progress", value: "in-progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Rejected", value: "rejected" },
  { label: "No show", value: "no-show" },
];

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getPatientName(appointment: OperatorAppointment): string {
  const patient = appointment.patientId;

  return typeof patient === "string"
    ? "Patient"
    : patient?.name || "Unknown patient";
}

function getPatientEmail(appointment: OperatorAppointment): string {
  const patient = appointment.patientId;

  return typeof patient === "string" ? "" : patient?.email || "";
}

function getSlotTime(appointment: OperatorAppointment): string {
  const slot = appointment.slotId;

  if (!slot || typeof slot === "string") {
    return "Time not assigned";
  }

  const format = (value: string) => {
    const [hours, minutes] = value.split(":").map(Number);

    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return value;
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return new Intl.DateTimeFormat("en-BD", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  return `${format(slot.startTime)} - ${format(slot.endTime)}`;
}

function getStatusClasses(status: AppointmentStatus): string {
  const styles: Record<AppointmentStatus, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
    "in-progress": "bg-violet-50 text-violet-700 ring-violet-200",
    completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
    rejected: "bg-red-50 text-red-700 ring-red-200",
    "no-show": "bg-slate-100 text-slate-700 ring-slate-200",
  };

  return styles[status] || styles.pending;
}

function getStatusLabel(status: AppointmentStatus): string {
  return status
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatCurrency(amount: number, currency = "BDT"): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function OperatorPrescriptionsPage() {
  const [appointments, setAppointments] = useState<OperatorAppointment[]>([]);

  const [pagination, setPagination] = useState<
    OperatorQueueResponse["pagination"]
  >({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [page, setPage] = useState(1);
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<AppointmentStatus | "all">("all");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAppointments = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await getOperatorQueue({
          page,
          limit: PAGE_SIZE,
          date: date || undefined,
          status: status === "all" ? undefined : status,
        });

        setAppointments(response.data);
        setPagination(response.pagination);
        setError("");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load appointments."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, date, status]
  );

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setLoading(true);

      try {
        const response = await getOperatorQueue({
          page,
          limit: PAGE_SIZE,
          date: date || undefined,
          status: status === "all" ? undefined : status,
        });

        if (!active) return;

        setAppointments(response.data);
        setPagination(response.pagination);
        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error ? err.message : "Unable to load appointments."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadAppointments();

    return () => {
      active = false;
    };
  }, [page, date, status]);

  const filteredAppointments = appointments.filter((appointment) => {
    const patientName = getPatientName(appointment).toLowerCase();
    const patientEmail = getPatientEmail(appointment).toLowerCase();
    const reference = (appointment.bookingReference || "").toLowerCase();

    const query = search.trim().toLowerCase();

    return (
      !query ||
      patientName.includes(query) ||
      patientEmail.includes(query) ||
      reference.includes(query)
    );
  });

  const completedCount = appointments.filter(
    (appointment) => appointment.status === "completed"
  ).length;

  const inProgressCount = appointments.filter(
    (appointment) => appointment.status === "in-progress"
  ).length;

  const handleStatusChange = (value: string) => {
    setPage(1);
    setStatus(value as AppointmentStatus | "all");
  };

  const handleDateChange = (value: string) => {
    setPage(1);
    setDate(value);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) {
      return;
    }

    setPage(nextPage);
  };

  return (
    <main className="min-h-screen bg-slate-50/70 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard/operator"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <FileText size={24} />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Prescriptions
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Manage patient prescriptions through their appointments.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchAppointments(true)}
            disabled={loading || refreshing}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {/* Summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Total appointments"
            value={loading ? "—" : String(pagination.total)}
            icon={<CalendarDays size={23} />}
            iconClass="bg-emerald-50 text-emerald-700"
          />

          <SummaryCard
            label="Completed on this page"
            value={loading ? "—" : String(completedCount)}
            icon={<CheckCircle2 size={23} />}
            iconClass="bg-blue-50 text-blue-700"
          />

          <SummaryCard
            label="In progress on this page"
            value={loading ? "—" : String(inProgressCount)}
            icon={<Activity size={23} />}
            iconClass="bg-violet-50 text-violet-700"
          />
        </section>

        {/* Information */}
        <section className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-800">
          <Stethoscope size={20} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">
              Appointment-based prescription management
            </p>

            <p className="mt-1 leading-6 text-blue-700">
              Open an appointment to create a new prescription or review
              prescriptions already associated with that appointment.
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <Search size={18} className="text-emerald-700" />

            <h2 className="font-semibold text-slate-900">
              Find patient appointments
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search patient or booking ID..."
                aria-label="Search patient or booking ID"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="relative">
              <CalendarDays
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="date"
                value={date}
                onChange={(event) => handleDateChange(event.target.value)}
                aria-label="Filter by appointment date"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={status}
              onChange={(event) => handleStatusChange(event.target.value)}
              aria-label="Filter by appointment status"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {(date || status !== "all" || search) && (
            <button
              type="button"
              onClick={() => {
                setDate("");
                setStatus("all");
                setSearch("");
                setPage(1);
              }}
              className="mt-3 text-sm font-semibold text-rose-600 transition hover:text-rose-700"
            >
              Clear all filters
            </button>
          )}
        </section>

        {/* Appointment list */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Patient appointments</h2>

              <p className="mt-1 text-xs text-slate-500">
                Select an appointment to manage its prescriptions.
              </p>
            </div>

            <span className="text-sm text-slate-500">
              {loading ? "Loading..." : `${pagination.total} appointments`}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-3 p-8">
              <Loader2 size={30} className="animate-spin text-emerald-600" />

              <p className="text-sm text-slate-500">
                Loading patient appointments...
              </p>
            </div>
          ) : error ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="mb-4 rounded-2xl bg-rose-50 p-4 text-rose-600">
                <AlertCircle size={28} />
              </div>

              <h3 className="font-semibold text-slate-900">
                Unable to load appointments
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-500">{error}</p>

              <button
                type="button"
                onClick={() => void fetchAppointments(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500">
                <FileText size={28} />
              </div>

              <h3 className="font-semibold text-slate-900">
                No appointments found
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                No appointments match your current filters. Try changing the
                search, date, or status.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-900 text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Patient</th>

                      <th className="px-5 py-4 font-semibold">Appointment</th>

                      <th className="px-5 py-4 font-semibold">Time</th>

                      <th className="px-5 py-4 font-semibold">Consultation</th>

                      <th className="px-5 py-4 font-semibold">Status</th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map((appointment) => (
                      <tr
                        key={appointment._id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                              <UserRound size={19} />
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900">
                                {getPatientName(appointment)}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {getPatientEmail(appointment) ||
                                  "No email available"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {formatDate(appointment.appointmentDate)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {appointment.bookingReference ||
                              "No booking reference"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-700">
                            <Clock3 size={15} className="text-slate-400" />
                            {getSlotTime(appointment)}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {appointment.consultationMode === "in-person"
                            ? "In person"
                            : "Online"}

                          <p className="mt-1 text-xs font-semibold text-slate-500">
                            {formatCurrency(
                              appointment.consultationFee,
                              appointment.currency || "BDT"
                            )}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClasses(
                              appointment.status
                            )}`}
                          >
                            {getStatusLabel(appointment.status)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/dashboard/operator/appointments/${appointment._id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                          >
                            Open appointment
                            <ArrowRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile and tablet cards */}
              <div className="grid grid-cols-1 gap-3 p-4 lg:hidden">
                {filteredAppointments.map((appointment) => (
                  <article
                    key={appointment._id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                          <UserRound size={19} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-slate-900">
                            {getPatientName(appointment)}
                          </h3>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {getPatientEmail(appointment) ||
                              "No email available"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClasses(
                          appointment.status
                        )}`}
                      >
                        {getStatusLabel(appointment.status)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {formatDate(appointment.appointmentDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Time</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {getSlotTime(appointment)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Consultation mode
                        </p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {appointment.consultationMode === "in-person"
                            ? "In person"
                            : "Online"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Consultation fee
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {formatCurrency(
                            appointment.consultationFee,
                            appointment.currency || "BDT"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">
                        Ref: {appointment.bookingReference || "Not available"}
                      </p>

                      <Link
                        href={`/dashboard/operator/appointments/${appointment._id}`}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                      >
                        Open appointment
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {/* Pagination */}
          {!loading && !error && pagination.totalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
                <span className="ml-2">
                  ({pagination.total} total appointments)
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={15} />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.totalPages}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Security note */}
        <section className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

          <p>
            Patient information and clinical records are displayed according to
            your authorized operator access. Prescription creation and review
            are handled through the appointment details page.
          </p>
        </section>
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  iconClass,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>{icon}</div>
      </div>
    </div>
  );
}
