"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Home,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
  Stethoscope,
  Users,
  AlertCircle,
  ArrowUpRight,
  LifeBuoy,
} from "lucide-react";

import {
  getDoctorDashboardOverview,
  type DoctorDashboardOverview,
  type DoctorDashboardAppointment,
} from "@/lib/api/doctor-dashboard";

function formatDate(value?: string | Date) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string) {
  if (!value) return "Time not specified";
  return value;
}

function formatCurrency(amount?: number, currency = "BDT") {
  if (typeof amount !== "number") return "—";

  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;

  return "Unable to load dashboard data. Please try again.";
}

function StatusBadge({ status }: { status?: string }) {
  const normalized = (status || "pending").toLowerCase();

  const styles: Record<string, string> = {
    confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    cancelled: "bg-red-50 text-red-700 ring-red-200",
    rejected: "bg-red-50 text-red-700 ring-red-200",
    paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    unpaid: "bg-amber-50 text-amber-700 ring-amber-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        styles[normalized] || "bg-slate-50 text-slate-600 ring-slate-200"
      }`}
    >
      {normalized}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: number | string;
  description: string;
  icon: typeof CalendarDays;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
      <div className="rounded-2xl bg-emerald-50 p-4">
        <CalendarDays className="h-8 w-8 text-emerald-700" />
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-900">
        No appointments found
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        Your upcoming appointments will appear here when patients book
        consultations with you.
      </p>
    </div>
  );
}

function AppointmentRow({
  appointment,
}: {
  appointment: DoctorDashboardAppointment;
}) {
  // patient type contains name, email, avatarUrl and id.
  const patientName = appointment.patient?.name || "Patient";

  return (
    <div className="grid gap-4 border-b border-slate-100 px-5 py-5 last:border-b-0 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">
          {patientName.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {patientName}
          </p>

          <p className="mt-1 truncate text-xs text-slate-500">
            {appointment.bookingReference || appointment.id}
          </p>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <CalendarDays className="h-4 w-4 text-slate-400" />
          {formatDate(appointment.appointmentDate)}
        </div>

        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          {formatTime(appointment.slot?.startTime)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={appointment.status} />

        {appointment.paymentStatus && (
          <StatusBadge status={appointment.paymentStatus} />
        )}
      </div>

      <div className="text-sm font-semibold text-slate-800 lg:text-right">
        {formatCurrency(
          appointment.consultationFee,
          appointment.currency || "BDT"
        )}
      </div>
    </div>
  );
}

export default function DoctorDashboardPage() {
  const [data, setData] = useState<DoctorDashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getDoctorDashboardOverview()
      .then((result) => {
        if (!active) return;

        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(getErrorMessage(err));
        setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const result = await getDoctorDashboardOverview();
      setData(result);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  const stats = data?.stats;
  const appointments = data?.appointments || [];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-emerald-700" />

          <p className="mt-4 text-sm text-slate-500">
            Loading doctor dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-full w-full bg-slate-50/70 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9 xl:px-10">
      <div className="mx-auto w-full max-w-[1600px] space-y-7">
        {/* Breadcrumb and navigation */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm"
          >
            <Link
              href="/dashboard/doctor"
              className="font-medium text-slate-500 transition hover:text-emerald-700"
            >
              Dashboard
            </Link>

            <ChevronRight className="h-4 w-4 text-slate-400" />

            <span
              aria-current="page"
              className="font-semibold text-emerald-800"
            >
              Doctor
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <Home className="h-4 w-4" />
              Home
            </Link>

            <Link
              href="/dashboard/support"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              <LifeBuoy className="h-4 w-4" />
              Support
            </Link>

            <Link
              href="/dashboard/doctor"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          </div>
        </div>

        {/* Page heading */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-emerald-100 p-2.5">
                <Stethoscope className="h-6 w-6 text-emerald-800" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Doctor Dashboard
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your consultations and monitor your practice.
                </p>
              </div>
            </div>

            {data?.doctor?.professionalTitle && (
              <p className="mt-4 text-sm font-medium text-emerald-800">
                {data.doctor.professionalTitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/doctor/schedule"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <CalendarDays className="h-4 w-4" />
              Manage Availability
            </Link>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </section>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

              <div>
                <p className="text-sm font-semibold text-red-800">
                  Unable to load dashboard data
                </p>

                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              disabled={refreshing}
              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        )}

        {/* Statistics */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">Overview</h2>

            <p className="mt-1 text-sm text-slate-500">
              Your practice statistics at a glance.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Appointments"
              value={stats?.totalAppointments ?? 0}
              description="All booked appointments"
              icon={CalendarDays}
              iconClass="bg-blue-50 text-blue-700"
            />

            <StatCard
              title="Today's Appointments"
              value={stats?.todayAppointments ?? 0}
              description="Appointments scheduled today"
              icon={Clock}
              iconClass="bg-amber-50 text-amber-700"
            />

            <StatCard
              title="Completed"
              value={stats?.completedAppointments ?? 0}
              description="Successfully completed consultations"
              icon={CheckCircle2}
              iconClass="bg-emerald-50 text-emerald-700"
            />

            <StatCard
              title="Total Patients"
              value={stats?.totalPatients ?? 0}
              description="Patients in your practice"
              icon={Users}
              iconClass="bg-violet-50 text-violet-700"
            />
          </div>
        </section>

        {/* Appointments */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Appointments
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Review your latest patient bookings.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              <Activity className="h-4 w-4" />
              {appointments.length} appointments
            </div>
          </div>

          {appointments.length > 0 ? (
            <div>
              {appointments.map((appointment) => (
                <AppointmentRow
                  key={appointment.id}
                  appointment={appointment}
                />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </section>

        {/* Footer navigation */}
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3 className="font-semibold text-slate-900">
              Need to go somewhere else?
            </h3>

            <p className="mt-1 text-sm text-slate-600">
              Navigate back to your main dashboard or CuraNova homepage.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/doctor"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              Dashboard
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
            >
              <Home className="h-4 w-4" />
              Homepage
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
