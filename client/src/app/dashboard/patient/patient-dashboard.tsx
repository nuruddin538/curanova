"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  CreditCard,
  HeartPulse,
  RefreshCw,
  Stethoscope,
  BriefcaseBusiness,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import {
  getMyAppointments,
  getMyPayments,
  type PatientAppointment,
  type PatientPayment,
} from "@/lib/api/patient-dashboard";

const statusStyles: Record<PatientAppointment["status"], string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "in-progress": "bg-blue-50 text-blue-700 ring-blue-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  "no-show": "bg-orange-50 text-orange-700 ring-orange-200",
};

function formatDate(date?: string | null) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function formatCurrency(amount: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getAppointmentDate(appointment: PatientAppointment) {
  return appointment.slot?.date || appointment.appointmentDate;
}

function isUpcoming(appointment: PatientAppointment) {
  const appointmentDate = new Date(
    `${getAppointmentDate(appointment).slice(0, 10)}T00:00:00`
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    appointmentDate >= today &&
    (appointment.status === "pending" || appointment.status === "confirmed")
  );
}

function formatStatus(status: string) {
  return status
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof CalendarDays;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

export default function PatientDashboardPage() {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);

  const [payments, setPayments] = useState<PatientPayment[]>([]);

  const [totalAppointments, setTotalAppointments] = useState(0);
  const [totalPayments, setTotalPayments] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [appointmentResult, paymentResult] = await Promise.allSettled([
          getMyAppointments(1, 100),
          getMyPayments(1, 100),
        ]);

        if (!active) return;

        let failedRequests = 0;

        if (appointmentResult.status === "fulfilled") {
          setAppointments(appointmentResult.value.data ?? []);
          setTotalAppointments(
            appointmentResult.value.pagination?.total ??
              appointmentResult.value.data?.length ??
              0
          );
        } else {
          failedRequests++;
        }

        if (paymentResult.status === "fulfilled") {
          setPayments(paymentResult.value.data ?? []);
          setTotalPayments(
            paymentResult.value.pagination?.total ??
              paymentResult.value.data?.length ??
              0
          );
        } else {
          failedRequests++;
        }

        if (failedRequests === 2) {
          toast.error("Unable to load your dashboard information.");
        } else if (failedRequests === 1) {
          toast.error("Some dashboard information could not be loaded.");
        }
      } catch {
        if (active) {
          toast.error("Something went wrong while loading your dashboard.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter(isUpcoming)
      .sort(
        (a, b) =>
          new Date(getAppointmentDate(a)).getTime() -
          new Date(getAppointmentDate(b)).getTime()
      );
  }, [appointments]);

  const completedAppointments = useMemo(
    () => appointments.filter((item) => item.status === "completed").length,
    [appointments]
  );

  const paidAmount = useMemo(
    () =>
      payments
        .filter((payment) => payment.status === "paid")
        .reduce((total, payment) => total + payment.amountMinor, 0),
    [payments]
  );

  const recentAppointments = useMemo(
    () =>
      [...appointments]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5),
    [appointments]
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    setReloadKey((previous) => previous + 1);
  };

  return (
    <main className="min-h-screen bg-[#F2F7F5] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Dashboard Header */}
        <section className="overflow-hidden rounded-3xl bg-linear-to-r from-[#073B3A] via-[#075B53] to-[#0B806C] p-6 text-white shadow-lg sm:p-8 lg:p-10">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50">
                <HeartPulse size={15} />
                CuraNova Patient Portal
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Your Health, Our Priority.
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-emerald-50/85 sm:text-base">
                Welcome to your personal healthcare dashboard. Manage
                appointments, track payments and stay connected with your
                healthcare providers.
              </p>

              <Link
                href="/doctors"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#075B53] shadow-sm transition hover:bg-emerald-50"
              >
                <CalendarPlus size={18} />
                Book an Appointment
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 md:flex lg:h-44 lg:w-44">
              <HeartPulse className="text-white" size={88} strokeWidth={1.2} />
            </div>
          </div>
        </section>

        <Link
          href="/dashboard/patient/applications"
          className="group flex flex-col gap-4 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <BriefcaseBusiness size={23} />
            </span>
            <span>
              <span className="block font-bold text-slate-900">
                Grow with CuraNova
              </span>
              <span className="mt-1 block text-sm leading-6 text-slate-600">
                Apply to become a verified Doctor or manage a Clinic as an
                Operator. Track your application status here.
              </span>
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-700 group-hover:gap-3">
            Apply for a Role <ArrowRight size={17} />
          </span>
        </Link>

        {/* Section Heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Dashboard Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A summary of your healthcare activities.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Appointments"
            value={isLoading ? "—" : totalAppointments}
            description="All your registered appointments"
            icon={CalendarDays}
            iconClass="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            title="Upcoming Visits"
            value={isLoading ? "—" : upcomingAppointments.length}
            description="Pending and confirmed visits"
            icon={Clock3}
            iconClass="bg-blue-50 text-blue-700"
          />

          <StatCard
            title="Completed Visits"
            value={isLoading ? "—" : completedAppointments}
            description="Completed appointments in loaded records"
            icon={CheckCircle2}
            iconClass="bg-violet-50 text-violet-700"
          />

          <StatCard
            title="Payment Records"
            value={isLoading ? "—" : totalPayments}
            description="Your payment transactions"
            icon={Wallet}
            iconClass="bg-amber-50 text-amber-700"
          />
        </section>

        {/* Main Content */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Appointments */}
          <div className="space-y-5 xl:col-span-2">
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Upcoming Appointments
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your next scheduled doctor visits.
                  </p>
                </div>

                <Link
                  href="/dashboard/patient/appointments"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  View All <ArrowRight size={15} />
                </Link>
              </div>

              <div className="mt-6 space-y-4">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="animate-spin text-emerald-600" />
                    <span className="ml-3 text-sm text-slate-500">
                      Loading appointments...
                    </span>
                  </div>
                ) : upcomingAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
                    <CalendarDays
                      className="mx-auto text-slate-400"
                      size={36}
                    />

                    <h3 className="mt-3 font-semibold text-slate-800">
                      No upcoming appointments
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      Book an appointment with a doctor to get started.
                    </p>

                    <Link
                      href="/doctors"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                    >
                      <Stethoscope size={16} />
                      Find a Doctor
                    </Link>
                  </div>
                ) : (
                  upcomingAppointments.slice(0, 4).map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-emerald-700">
                          {appointment.doctor?.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={appointment.doctor.image}
                              alt={appointment.doctor.name}
                              className="size-full object-cover"
                            />
                          ) : (
                            <Stethoscope size={22} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-slate-900">
                            {appointment.doctor?.name || "Doctor"}
                          </h3>

                          <p className="mt-1 truncate text-sm text-slate-500">
                            {appointment.doctor?.professionalTitle ||
                              "Healthcare Professional"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Ref: {appointment.bookingReference}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="text-sm font-semibold text-slate-800">
                            {formatDate(getAppointmentDate(appointment))}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {appointment.slot?.startTime || "Time unavailable"}
                          </p>
                        </div>

                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                            statusStyles[appointment.status]
                          }`}
                        >
                          {formatStatus(appointment.status)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Appointments */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Recent Appointments
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your latest appointment activity.
                  </p>
                </div>

                <CalendarCheck className="text-emerald-700" size={23} />
              </div>

              <div className="mt-5 space-y-3">
                {isLoading ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    Loading recent activity...
                  </p>
                ) : recentAppointments.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-500">
                    No appointment history available.
                  </p>
                ) : (
                  recentAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {appointment.doctor?.name || "Doctor"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(appointment.appointmentDate)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                            statusStyles[appointment.status]
                          }`}
                        >
                          {formatStatus(appointment.status)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Content */}
          <aside className="space-y-5">
            {/* Quick Actions */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Quick Actions
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage your healthcare activities.
              </p>

              <div className="mt-5 space-y-3">
                <Link
                  href="/doctors"
                  className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3.5 transition hover:bg-emerald-100"
                >
                  <div className="rounded-lg bg-white p-2 text-emerald-700">
                    <CalendarPlus size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      Book Appointment
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Find and consult a doctor
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-emerald-700" />
                </Link>

                <Link
                  href="/dashboard/patient/appointments"
                  className="flex items-center gap-3 rounded-xl bg-blue-50 p-3.5 transition hover:bg-blue-100"
                >
                  <div className="rounded-lg bg-white p-2 text-blue-700">
                    <CalendarDays size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      My Appointments
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      View and manage visits
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-blue-700" />
                </Link>

                <Link
                  href="/dashboard/patient/payments"
                  className="flex items-center gap-3 rounded-xl bg-violet-50 p-3.5 transition hover:bg-violet-100"
                >
                  <div className="rounded-lg bg-white p-2 text-violet-700">
                    <CreditCard size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      Payment History
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      View your transactions
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-violet-700" />
                </Link>

                <Link
                  href="/profile"
                  className="flex items-center gap-3 rounded-xl bg-amber-50 p-3.5 transition hover:bg-amber-100"
                >
                  <div className="rounded-lg bg-white p-2 text-amber-700">
                    <Activity size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      My Profile
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Manage personal information
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-amber-700" />
                </Link>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Payment Summary
                </h2>
                <Wallet className="text-emerald-700" size={22} />
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Your recorded successful payments.
              </p>

              <div className="mt-5 rounded-xl bg-emerald-50 p-4">
                <p className="text-xs font-medium text-emerald-700">
                  Total Paid (Loaded Records)
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-900">
                  {isLoading ? "—" : formatCurrency(paidAmount / 100)}
                </p>

                <p className="mt-1 text-xs text-emerald-700">
                  {payments.filter((item) => item.status === "paid").length}{" "}
                  successful transactions
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-slate-500">Total payment records</span>
                <span className="font-semibold text-slate-800">
                  {isLoading ? "—" : totalPayments}
                </span>
              </div>

              <Link
                href="/dashboard/patient/payments"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
              >
                View Payment History
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Health Reminder */}
            <div className="rounded-2xl bg-linear-to-br from-[#073B3A] to-[#087765] p-5 text-white shadow-sm">
              <div className="flex items-center gap-2">
                <HeartPulse size={21} />
                <h2 className="font-bold">Stay Healthy</h2>
              </div>

              <p className="mt-3 text-sm leading-6 text-emerald-50/90">
                Regular checkups and timely consultations can help you stay on
                top of your health.
              </p>

              <Link
                href="/doctors"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-emerald-100"
              >
                Explore Doctors
                <ArrowRight size={16} />
              </Link>
            </div>
          </aside>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 pt-5 text-center">
          <p className="text-xs text-slate-500">
            CuraNova Patient Portal · Your Health, Our Priority.
          </p>
        </footer>
      </div>
    </main>
  );
}
