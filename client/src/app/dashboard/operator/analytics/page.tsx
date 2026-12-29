"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { apiRequest, ApiError } from "@/lib/services/api";

interface OperatorAnalytics {
  clinicCount: number;
  revenue: {
    totalRevenue: number;
    currency: "BDT";
    paidAppointments: number;
  };
  appointments: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
  };
  monthlyVolume: {
    period: "last-12-months";
    timezone: "Asia/Dhaka";
    data: {
      month: string;
      totalAppointments: number;
      completedAppointments: number;
      cancelledAppointments: number;
    }[];
  };
  ratings: {
    averageRating: number;
    totalReviews: number;
  };
  generatedAt: string;
}

interface AnalyticsApiResponse {
  success: boolean;
  message?: string;
  data: OperatorAnalytics;
}

function formatCurrency(amount: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatMonth(value: string) {
  const date = new Date(`${value}-01T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en", { month: "short", year: "2-digit" });
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function OperatorAnalyticsPage() {
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const response = await apiRequest<AnalyticsApiResponse>(
          "/analytics/operator",
          {
            method: "GET",
            authenticated: true,
            cache: "no-store",
          }
        );

        if (!response.success || !response.data) {
          throw new Error(
            response.message || "Unable to load operator analytics."
          );
        }

        if (active) {
          setAnalytics(response.data);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Something went wrong while loading analytics."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAnalytics();

    return () => {
      active = false;
    };
  }, []);

  const chartData = useMemo(
    () =>
      analytics?.monthlyVolume.data.map((item) => ({
        month: formatMonth(item.month),
        appointments: item.totalAppointments,
        completed: item.completedAppointments,
        cancelled: item.cancelledAppointments,
      })) ?? [],
    [analytics]
  );

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <Loader2 className="animate-spin" size={20} />
          Loading analytics...
        </div>
      </main>
    );
  }

  if (error || !analytics) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-2 font-semibold text-red-700">
            <XCircle size={20} />
            Analytics unavailable
          </div>
          <p className="mt-2 text-sm text-red-600">
            {error || "No analytics data was returned by the server."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const { appointments, revenue, ratings } = analytics;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-7 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-teal-700">
            Operator Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Analytics Overview
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor appointments, revenue, and patient feedback across your
            managed clinics.
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Updated:{" "}
          {new Date(analytics.generatedAt).toLocaleString("en-BD", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Dhaka",
          })}
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(revenue.totalRevenue, revenue.currency)}
          description={`${revenue.paidAppointments} paid appointments`}
          icon={Wallet}
        />
        <StatCard
          title="Total Appointments"
          value={appointments.total.toLocaleString("en-BD")}
          description="All appointment records"
          icon={CalendarDays}
        />
        <StatCard
          title="Completed Appointments"
          value={appointments.completed.toLocaleString("en-BD")}
          description="Successfully completed"
          icon={CheckCircle2}
        />
        <StatCard
          title="Average Rating"
          value={ratings.averageRating.toFixed(1)}
          description={`${ratings.totalReviews} total reviews`}
          icon={Star}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Pending"
          value={appointments.pending.toLocaleString("en-BD")}
          description="Awaiting further action"
          icon={Clock3}
        />
        <StatCard
          title="Confirmed"
          value={appointments.confirmed.toLocaleString("en-BD")}
          description="Scheduled appointments"
          icon={CalendarCheck}
        />
        <StatCard
          title="Paid Appointments"
          value={revenue.paidAppointments.toLocaleString("en-BD")}
          description="Successfully paid"
          icon={Activity}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            Appointment Trends
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Monthly appointment activity over the last 12 months.
          </p>
        </div>

        {chartData.length > 0 ? (
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <Tooltip
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="appointments"
                  name="Total"
                  fill="#0f766e"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#38bdf8"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="cancelled"
                  name="Cancelled"
                  fill="#f97316"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <CalendarDays className="text-slate-300" size={36} />
            <p className="mt-3 text-sm font-medium text-slate-600">
              No appointment activity yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Monthly statistics will appear when appointments are recorded.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Appointment Summary
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Current appointment status breakdown.
        </p>

        <div className="mt-5 space-y-4">
          {[
            {
              label: "Completed",
              value: appointments.completed,
              color: "bg-teal-600",
            },
            {
              label: "Confirmed",
              value: appointments.confirmed,
              color: "bg-sky-500",
            },
            {
              label: "Pending",
              value: appointments.pending,
              color: "bg-amber-500",
            },
          ].map((item) => {
            const percentage =
              appointments.total > 0
                ? Math.min((item.value / appointments.total) * 100, 100)
                : 0;

            return (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {item.label}
                  </span>
                  <span className="text-slate-500">
                    {item.value.toLocaleString("en-BD")}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        Reporting timezone: {analytics.monthlyVolume.timezone}
      </p>
    </main>
  );
}
