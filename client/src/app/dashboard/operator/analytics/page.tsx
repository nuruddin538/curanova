"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Star,
  TrendingUp,
  Wallet,
  XCircle,
} from "lucide-react";

import {
  getOperatorAnalytics,
  type OperatorAnalytics,
} from "@/lib/api/operator-dashboard";

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatMonth(year: number, month: number): string {
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

function getPercentage(value: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, (value / total) * 100));
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: string;
  description: string;
  icon: typeof CalendarDays;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function OperatorAnalyticsPage() {
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getOperatorAnalytics()
      .then((result) => {
        if (!active) return;
        setAnalytics(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load analytics data."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    setError("");

    try {
      const result = await getOperatorAnalytics();
      setAnalytics(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to refresh analytics."
      );
    } finally {
      setRefreshing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-emerald-600" size={34} />
        <p className="text-sm text-slate-500">Loading analytics...</p>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <Activity className="mb-4 text-rose-500" size={38} />

        <h2 className="text-xl font-bold text-slate-900">
          Unable to load analytics
        </h2>

        <p className="mt-2 text-sm text-slate-500">{error}</p>

        <button
          type="button"
          onClick={handleRefresh}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  if (!analytics) return null;

  const { appointments, earnings, feedback, monthlyAppointments } = analytics;

  const completionRate = getPercentage(
    appointments.completed,
    appointments.total
  );

  const cancellationRate = getPercentage(
    appointments.cancelled,
    appointments.total
  );

  const monthlyData = [...monthlyAppointments].sort(
    (a, b) => a._id.year - b._id.year || a._id.month - b._id.month
  );

  const maxMonthlyAppointments = Math.max(
    1,
    ...monthlyData.map((item) => item.total)
  );

  return (
    <div className="min-h-screen bg-slate-50/70 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard/operator"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Analytics & Earnings
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Monitor your appointments, earnings and professional performance.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh data
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            {error} Showing the previously loaded data.
          </div>
        )}

        {/* Earnings overview */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Wallet className="text-emerald-700" size={20} />
            <h2 className="text-lg font-bold text-slate-900">
              Earnings overview
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-linear-to-br from-emerald-800 to-teal-700 p-6 text-white shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-emerald-100">
                  Total paid revenue
                </p>
                <Wallet size={22} className="text-emerald-100" />
              </div>

              <h3 className="mt-5 text-3xl font-bold tracking-tight">
                {formatCurrency(earnings.totalRevenue)}
              </h3>

              <p className="mt-3 text-xs text-emerald-100">
                Based on recorded successful payments
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Successful payments
                </p>
                <CheckCircle2 className="text-emerald-600" size={22} />
              </div>

              <h3 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                {earnings.totalPayments.toLocaleString()}
              </h3>

              <p className="mt-3 text-xs text-slate-500">
                Total paid transactions
              </p>
            </div>
          </div>
        </section>

        {/* Appointment statistics */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Activity className="text-emerald-700" size={20} />
            <h2 className="text-lg font-bold text-slate-900">
              Appointment statistics
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total appointments"
              value={appointments.total.toLocaleString()}
              description="All recorded appointments"
              icon={CalendarDays}
              iconClass="bg-blue-50 text-blue-700"
            />

            <StatCard
              title="Completed"
              value={appointments.completed.toLocaleString()}
              description={`${completionRate.toFixed(1)}% completion rate`}
              icon={CheckCircle2}
              iconClass="bg-emerald-50 text-emerald-700"
            />

            <StatCard
              title="Pending"
              value={appointments.pending.toLocaleString()}
              description="Awaiting further action"
              icon={Clock3}
              iconClass="bg-amber-50 text-amber-700"
            />

            <StatCard
              title="Cancelled"
              value={appointments.cancelled.toLocaleString()}
              description={`${cancellationRate.toFixed(1)}% cancellation rate`}
              icon={XCircle}
              iconClass="bg-rose-50 text-rose-700"
            />
          </div>
        </section>

        {/* Performance and feedback */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">
                  Appointment performance
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Distribution of your appointment statuses
                </p>
              </div>

              <TrendingUp className="text-emerald-700" size={22} />
            </div>

            <div className="mt-6 space-y-5">
              {[
                {
                  label: "Completed",
                  value: appointments.completed,
                  color: "bg-emerald-500",
                },
                {
                  label: "Pending",
                  value: appointments.pending,
                  color: "bg-amber-500",
                },
                {
                  label: "Cancelled",
                  value: appointments.cancelled,
                  color: "bg-rose-500",
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-600">
                      {item.label}
                    </span>
                    <span className="font-bold text-slate-900">
                      {item.value.toLocaleString()}
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{
                        width: `${getPercentage(
                          item.value,
                          appointments.total
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Total appointments</span>
                <span className="font-bold text-slate-900">
                  {appointments.total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">Patient feedback</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your overall patient rating
                </p>
              </div>

              <Star className="fill-amber-400 text-amber-400" size={23} />
            </div>

            <div className="mt-8 flex flex-col items-center justify-center rounded-xl bg-amber-50/70 px-5 py-8">
              <div className="flex items-center gap-2">
                <Star className="fill-amber-400 text-amber-400" size={30} />
                <span className="text-4xl font-bold text-slate-900">
                  {Number(feedback.averageRating || 0).toFixed(1)}
                </span>
                <span className="mt-2 text-sm text-slate-500">/ 5</span>
              </div>

              <div className="mt-3 flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={18}
                    className={
                      index < Math.round(feedback.averageRating || 0)
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }
                  />
                ))}
              </div>

              <p className="mt-4 text-sm font-medium text-slate-700">
                {feedback.totalReviews.toLocaleString()} patient reviews
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Average rating from recorded feedback
              </p>
            </div>
          </div>
        </section>

        {/* Monthly appointments */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Monthly appointments</h2>
              <p className="mt-1 text-xs text-slate-500">
                Monthly appointment activity and completed visits
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Total
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-200" />
                Completed
              </span>
            </div>
          </div>

          {monthlyData.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <CalendarDays size={34} className="text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                No monthly appointment data available
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Appointment activity will appear here when available.
              </p>
            </div>
          ) : (
            <div className="mt-8 space-y-5">
              {monthlyData.map((item) => {
                const totalWidth = (item.total / maxMonthlyAppointments) * 100;

                const completedWidth =
                  item.total > 0
                    ? (item.completed / item.total) * totalWidth
                    : 0;

                return (
                  <div
                    key={`${item._id.year}-${item._id.month}`}
                    className="grid grid-cols-[65px_minmax(0,1fr)_45px] items-center gap-3 sm:grid-cols-[85px_minmax(0,1fr)_55px]"
                  >
                    <span className="text-xs font-medium text-slate-500">
                      {formatMonth(item._id.year, item._id.month)}
                    </span>

                    <div className="h-5 overflow-hidden rounded-md bg-slate-100">
                      <div
                        className="flex h-full overflow-hidden rounded-md"
                        style={{ width: `${totalWidth}%` }}
                      >
                        <div
                          className="h-full bg-emerald-500"
                          style={{
                            width: `${
                              (completedWidth / (totalWidth || 1)) * 100
                            }%`,
                          }}
                        />
                        <div className="h-full flex-1 bg-teal-200" />
                      </div>
                    </div>

                    <span className="text-right text-xs font-bold text-slate-700">
                      {item.total}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick navigation */}
        <section className="flex flex-col gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Manage your daily operations
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Review your schedule and manage patient appointments.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/operator/schedule"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <CalendarDays size={16} />
              Schedule
              <ArrowUpRight size={15} />
            </Link>

            <Link
              href="/dashboard/operator/queue"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Patient queue
              <ArrowDownRight size={15} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
