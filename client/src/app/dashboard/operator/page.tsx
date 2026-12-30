"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  ArrowRight,
  Home,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Loader2,
  RefreshCw,
  Stethoscope,
  Users,
  UserRound,
  AlertCircle,
  ClipboardList,
  TrendingUp,
  LifeBuoy,
} from "lucide-react";

import {
  getOperatorOverview,
  getOperatorQueue,
  type OperatorOverview,
  type OperatorAppointment,
} from "@/lib/api/operator-dashboard";

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatTime = (value: string) => {
  if (!value) return "--:--";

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

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

const getPatientName = (appointment: OperatorAppointment) => {
  if (
    typeof appointment.patientId === "object" &&
    appointment.patientId !== null
  ) {
    return appointment.patientId.name || "Unknown patient";
  }

  return "Patient information unavailable";
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "confirmed":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "in-progress":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "cancelled":
    case "rejected":
    case "no-show":
      return "bg-red-50 text-red-700 ring-red-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
};

/* -------------------------------------------------------------------------- */
/*                                   PAGE                                     */
/* -------------------------------------------------------------------------- */

export default function OperatorDashboardPage() {
  const [overview, setOverview] = useState<OperatorOverview | null>(null);
  const [appointments, setAppointments] = useState<OperatorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const [overviewResult, queueResult] = await Promise.all([
        getOperatorOverview(),
        getOperatorQueue({
          page: 1,
          limit: 6,
        }),
      ]);

      setOverview(overviewResult);
      setAppointments(Array.isArray(queueResult?.data) ? queueResult.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadDashboard]);

  /* ------------------------------------------------------------------------ */
  /*                                  LOADING                                 */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-9 w-9 animate-spin text-teal-600" />
          <p className="text-sm font-medium">
            Loading your specialist dashboard...
          </p>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*                                   ERROR                                  */
  /* ------------------------------------------------------------------------ */

  if (error && !overview) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle className="h-7 w-7" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          Unable to load dashboard
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">{error}</p>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  if (!overview) return null;

  const { operator, clinics, statistics } = overview;

  /* ------------------------------------------------------------------------ */
  /*                                    UI                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-7 pb-10">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-700">
            <Building2 className="h-4 w-4" />
            Clinic Management Workspace
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Manage your schedule, patients and consultations from one place.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Link
            href="/dashboard/support"
            className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-sm transition hover:bg-teal-50"
          >
            <LifeBuoy className="h-4 w-4" />
            Support
          </Link>

          <Link
            href="/"
            className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-sm transition hover:bg-teal-50"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>

          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}. Some dashboard information may be outdated.</p>
        </div>
      )}

      {/* Operator Profile */}
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-teal-700 via-teal-600 to-cyan-700 p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-35 border-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-white/5 blur-2xl" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
              <Stethoscope className="h-8 w-8" />
            </div>

            <div>
              <p className="text-sm font-medium text-teal-100">
                Clinic operator
              </p>

              <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                {operator.name || "Clinic Manager"}
              </h2>

              <p className="mt-1 text-sm text-teal-100">
                Managing {clinics} approved clinic{clinics === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium sm:self-center">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
            Authorized clinic manager
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your activity</h2>
            <p className="mt-1 text-sm text-slate-500">
              An overview of your appointment activity and schedule.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Upcoming appointments"
            value={statistics.upcomingAppointments}
            description="Scheduled and active consultations"
            icon={CalendarDays}
            iconClass="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="Active schedule slots"
            value={statistics.totalSlots}
            description="Active slots across your clinics"
            icon={Clock3}
            iconClass="bg-teal-50 text-teal-600"
          />

          <StatCard
            title="Total appointments"
            value={statistics.totalAppointments}
            description="Appointments across managed clinics"
            icon={Users}
            iconClass="bg-violet-50 text-violet-600"
          />

          <StatCard
            title="Approved doctors"
            value={statistics.totalDoctors}
            description="Doctors across managed clinics"
            icon={Stethoscope}
            iconClass="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-500">
            Access your most important dashboard activities.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <ActionCard
            href="/dashboard/operator/schedule"
            title="Manage schedule"
            description="Create, update and manage consultation slots."
            icon={CalendarPlus}
          />

          <ActionCard
            href="/dashboard/operator/queue"
            title="Patient queue"
            description="Review appointments and manage consultations."
            icon={ClipboardList}
          />

          <ActionCard
            href="/dashboard/operator/analytics"
            title="Analytics & earnings"
            description="Review appointment statistics and performance."
            icon={TrendingUp}
          />
        </div>
      </section>

      {/* Recent Appointments */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent appointments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your latest patient appointments.
            </p>
          </div>

          <Link
            href="/dashboard/operator/queue"
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 transition hover:text-teal-800"
          >
            View patient queue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {appointments.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <CalendarDays className="h-7 w-7" />
            </div>

            <h3 className="font-semibold text-slate-900">
              No appointments found
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Your patient appointments will appear here when patients book your
              available consultation slots.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map((appointment) => {
              const patientName = getPatientName(appointment);

              return (
                <div
                  key={appointment._id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                      <UserRound className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-900">
                        {patientName}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {appointment.bookingReference
                          ? `Booking: ${appointment.bookingReference}`
                          : "Appointment"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-slate-400" />
                      {formatDate(appointment.appointmentDate)}
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock3 className="h-4 w-4 text-slate-400" />
                      {typeof appointment.slotId === "object" &&
                      appointment.slotId !== null
                        ? `${formatTime(
                            appointment.slotId.startTime
                          )} - ${formatTime(appointment.slotId.endTime)}`
                        : "Time unavailable"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getStatusStyle(
                        appointment.status
                      )}`}
                    >
                      {appointment.status.replace("-", " ")}
                    </span>

                    <Link
                      href={`/dashboard/operator/appointments/${appointment._id}`}
                      aria-label={`View appointment for ${patientName}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer Information */}
      <section className="flex flex-col gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">
          <Activity className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Your professional workspace
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Keep your schedule updated and manage every consultation through
            your CuraNova specialist dashboard.
          </p>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              STATISTIC CARD                                */
/* -------------------------------------------------------------------------- */

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
          Overview
        </span>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          {value.toLocaleString("en-BD")}
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ACTION CARD                                 */
/* -------------------------------------------------------------------------- */

function ActionCard({
  href,
  title,
  description,
  icon: Icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
        <Icon className="h-6 w-6" />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      </div>

      <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-700" />
    </Link>
  );
}
