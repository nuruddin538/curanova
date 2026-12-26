"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  CalendarDays,
  Clock3,
  Video,
  MapPin,
  UserRound,
  ChevronLeft,
  ChevronRight,
  XCircle,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import {
  cancelMyAppointment,
  getMyAppointments,
  type PatientAppointment,
  type Pagination,
} from "@/lib/api/patient-dashboard";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
  "in-progress": "bg-violet-50 text-violet-700 ring-violet-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  rejected: "bg-gray-100 text-gray-700 ring-gray-200",
  "no-show": "bg-orange-50 text-orange-700 ring-orange-200",
};

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsedDate);
}

function formatCurrency(amount: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        statusStyles[status] ?? statusStyles.pending
      }`}
    >
      {status.replaceAll("-", " ")}
    </span>
  );
}

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);

  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchAppointments = async () => {
      try {
        const response = await getMyAppointments(page, 10);

        if (cancelled) return;

        setAppointments(response.data);
        setPagination(response.pagination ?? null);
      } catch (error) {
        if (cancelled) return;

        toast.error(
          error instanceof Error
            ? error.message
            : "Could not load appointments."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchAppointments();

    return () => {
      cancelled = true;
    };
  }, [page]);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);

      const response = await getMyAppointments(page, 10);

      setAppointments(response.data);
      setPagination(response.pagination ?? null);

      toast.success("Appointments refreshed.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not refresh appointments."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleCancel = async (appointmentId: string) => {
    try {
      setCancellingId(appointmentId);

      await cancelMyAppointment(appointmentId);

      toast.success("Appointment cancelled successfully.");
      setConfirmingId(null);

      const response = await getMyAppointments(page, 10);

      setAppointments(response.data);
      setPagination(response.pagination ?? null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Appointment cancellation failed."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handlePageChange = (nextPage: number) => {
    if (
      nextPage < 1 ||
      (pagination && nextPage > pagination.totalPages) ||
      nextPage === page
    ) {
      return;
    }

    setLoading(true);
    setPage(nextPage);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              PATIENT DASHBOARD
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              My Appointments
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your upcoming and previous consultations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <CalendarDays className="mx-auto h-12 w-12 text-slate-300" />

            <h2 className="mt-4 text-lg font-bold text-slate-800">
              No appointments yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Your booked consultations will appear here.
            </p>

            <Link
              href="/doctors"
              className="mt-6 inline-flex rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Find a Doctor
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <article
                  key={appointment.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-50 text-teal-700">
                        {appointment.doctor?.image ? (
                          <img
                            src={appointment.doctor.image}
                            alt={appointment.doctor.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserRound size={26} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <h2 className="truncate font-bold text-slate-900">
                          {appointment.doctor?.name ?? "Doctor"}
                        </h2>

                        <p className="mt-1 truncate text-sm text-slate-500">
                          {appointment.doctor?.professionalTitle ||
                            "Medical Professional"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Booking: {appointment.bookingReference}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={appointment.status} />
                  </div>

                  <div className="my-5 grid gap-4 border-y border-slate-100 py-5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-start gap-3">
                      <CalendarDays
                        className="mt-0.5 text-teal-700"
                        size={18}
                      />

                      <div>
                        <p className="text-xs text-slate-400">
                          Appointment date
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {formatDate(appointment.appointmentDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock3 className="mt-0.5 text-teal-700" size={18} />

                      <div>
                        <p className="text-xs text-slate-400">Time</p>

                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {appointment.slot
                            ? `${appointment.slot.startTime} - ${appointment.slot.endTime}`
                            : "Not available"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      {appointment.consultationMode === "online" ? (
                        <Video className="mt-0.5 text-teal-700" size={18} />
                      ) : (
                        <MapPin className="mt-0.5 text-teal-700" size={18} />
                      )}

                      <div>
                        <p className="text-xs text-slate-400">
                          Consultation type
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                          {appointment.consultationMode.replace("-", " ")}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Consultation fee</p>

                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {formatCurrency(
                          appointment.consultationFee,
                          appointment.currency
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-500">
                      Payment status:{" "}
                      <span className="font-semibold capitalize text-slate-700">
                        {appointment.paymentStatus}
                      </span>
                    </p>

                    {appointment.status === "pending" && (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        {(appointment.paymentStatus === "unpaid" ||
                          appointment.paymentStatus === "failed") && (
                          <Link
                            href={`/dashboard/patient/payments/checkout?appointmentId=${encodeURIComponent(
                              appointment.id
                            )}`}
                            className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
                          >
                            Pay now
                          </Link>
                        )}

                        {confirmingId === appointment.id ? (
                          <>
                            <span className="self-center text-sm text-slate-600">
                              Cancel this appointment?
                            </span>

                            <button
                              type="button"
                              onClick={() => setConfirmingId(null)}
                              disabled={cancellingId === appointment.id}
                              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Keep appointment
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleCancel(appointment.id)}
                              disabled={cancellingId === appointment.id}
                              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {cancellingId === appointment.id
                                ? "Cancelling..."
                                : "Confirm cancellation"}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmingId(appointment.id)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            <XCircle size={16} />
                            Cancel appointment
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ·{" "}
                  {pagination.total} appointments
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => handlePageChange(page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={loading || page >= (pagination?.totalPages ?? 1)}
                    onClick={() => handlePageChange(page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
