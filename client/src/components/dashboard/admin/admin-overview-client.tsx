"use client";
import type { ElementType } from "react";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  Stethoscope,
  Users,
  Wallet,
  AlertCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from "recharts";

import {
  getAdminOverview,
  type AdminOverviewData,
} from "@/lib/api/admin-overview";

function formatCurrency(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

const transactionStatusStyles: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  initiated: "bg-sky-50 text-sky-700",
  failed: "bg-red-50 text-red-700",
  cancelled: "bg-gray-100 text-gray-600",
  refunded: "bg-violet-50 text-violet-700",
};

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
  //   icon: React.ElementType;
  icon: ElementType;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E1ECE6] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#71857B]">{title}</p>
          <p className="mt-3 break-words text-2xl font-extrabold tracking-tight text-[#173E37] sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#91A39B]">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-base font-bold text-[#173E37] sm:text-lg">{title}</h2>
      <p className="mt-1 text-xs text-[#82958D] sm:text-sm">{description}</p>
    </div>
  );
}

export default function AdminOverviewClient() {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const result = await getAdminOverview();
      setOverview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await getAdminOverview();

        if (!cancelled) {
          setOverview(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load administrator analytics."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = overview?.stats;

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#E1ECE6] bg-white">
        <LoaderCircle className="animate-spin text-[#08796D]" size={34} />
        <p className="text-sm font-medium text-[#71857B]">
          Loading platform analytics...
        </p>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-red-100 bg-white px-5 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle size={26} />
        </div>

        <h2 className="mt-4 text-lg font-bold text-[#173E37]">
          Analytics could not be loaded
        </h2>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#82958D]">
          {error}
        </p>

        <button
          type="button"
          onClick={() => void loadOverview()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08796D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#06675D]"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  if (!overview || !stats) {
    return null;
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <p className="text-xs font-semibold uppercase tracking-wider text-[#08796D]">
              Platform control center
            </p>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#073B3A] sm:text-3xl">
            Good day, Administrator
          </h1>

          <p className="mt-2 text-sm text-[#82958D]">
            Monitor CuraNova&apos;s platform activity and performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview(true)}
          disabled={refreshing}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCEAE3] bg-white px-4 py-3 text-sm font-semibold text-[#173E37] shadow-sm transition hover:bg-[#F6FAF8] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh analytics
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Refresh failed. Showing the last successfully loaded information:{" "}
          {error}
        </div>
      )}

      {/* Primary statistics */}
      <section>
        <div className="mb-4">
          <SectionHeading
            title="Platform overview"
            description="Current totals across the CuraNova platform."
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Users"
            value={formatNumber(stats.totalUsers)}
            description={`${formatNumber(
              stats.totalPatients
            )} registered patients`}
            icon={Users}
            iconClass="bg-blue-50 text-blue-700"
          />

          <StatCard
            title="Total Revenue"
            value={formatCurrency(stats.totalRevenueMinor)}
            description={`${formatNumber(
              stats.successfulPayments
            )} successful payments`}
            icon={Wallet}
            iconClass="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            title="Active Appointments"
            value={formatNumber(stats.activeAppointments)}
            description={`${formatNumber(
              stats.totalAppointments
            )} total appointments`}
            icon={CalendarDays}
            iconClass="bg-violet-50 text-violet-700"
          />

          <StatCard
            title="Verified Doctors"
            value={formatNumber(stats.verifiedDoctors)}
            description={`${formatNumber(
              stats.totalDoctors
            )} registered doctors`}
            icon={Stethoscope}
            iconClass="bg-amber-50 text-amber-700"
          />
        </div>
      </section>

      {/* Secondary statistics */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-[#E1ECE6] bg-white p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Clock3 size={21} />
          </div>
          <div>
            <p className="text-xs text-[#82958D]">Pending Applications</p>
            <p className="mt-1 text-xl font-extrabold text-[#173E37]">
              {formatNumber(stats.pendingDoctorApplications)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#E1ECE6] bg-white p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <CreditCard size={21} />
          </div>
          <div>
            <p className="text-xs text-[#82958D]">Pending Payments</p>
            <p className="mt-1 text-xl font-extrabold text-[#173E37]">
              {formatNumber(stats.pendingPayments)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#E1ECE6] bg-white p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <p className="text-xs text-[#82958D]">Total Doctors</p>
            <p className="mt-1 text-xl font-extrabold text-[#173E37]">
              {formatNumber(stats.totalDoctors)}
            </p>
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="rounded-2xl border border-[#E1ECE6] bg-white p-4 sm:p-5 xl:col-span-3">
          <SectionHeading
            title="Revenue trend"
            description="Revenue from successful transactions."
          />

          <div className="mt-5 h-[260px] w-full">
            {overview.revenueTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#91A39B]">
                No revenue trend data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={overview.revenueTrend}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#EDF2EF"
                    strokeDasharray="4 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#82958D", fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={65}
                    tick={{ fill: "#82958D", fontSize: 11 }}
                    tickFormatter={(value: number) =>
                      `${Math.round(value / 100)}`
                    }
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value)),
                      "Revenue",
                    ]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #E1ECE6",
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenueMinor"
                    stroke="#08796D"
                    strokeWidth={3}
                    dot={{ r: 3, fill: "#08796D" }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="mt-2 text-[11px] text-[#91A39B]">
            Chart values are in BDT.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1ECE6] bg-white p-4 sm:p-5 xl:col-span-2">
          <SectionHeading
            title="Top specialties"
            description="Specialties ranked by appointment activity."
          />

          <div className="mt-5 h-[260px] w-full">
            {overview.topSpecialties.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#91A39B]">
                No specialty data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={overview.topSpecialties}
                  layout="vertical"
                  margin={{ top: 0, right: 10, left: 4, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#EDF2EF"
                    strokeDasharray="4 4"
                    horizontal={false}
                  />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={100}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#526B61", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #E1ECE6",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="appointments"
                    name="Appointments"
                    fill="#0B9480"
                    radius={[0, 6, 6, 0]}
                    barSize={17}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Recent transactions */}
      <section className="overflow-hidden rounded-2xl border border-[#E1ECE6] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#EDF2EF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <SectionHeading
              title="Recent transactions"
              description="Latest payment activity across the platform."
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#82958D]">
            <Activity size={15} />
            Payment activity
          </div>
        </div>

        {overview.recentTransactions.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-[#91A39B]">
            No transactions found.
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-[#F8FBF9] text-[11px] uppercase tracking-wider text-[#82958D]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Transaction</th>
                    <th className="px-5 py-3 font-semibold">Patient</th>
                    <th className="px-5 py-3 font-semibold">Provider</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EDF2EF]">
                  {overview.recentTransactions.map((transaction) => (
                    <tr key={transaction.id} className="text-sm">
                      <td className="px-5 py-4 font-semibold text-[#173E37]">
                        {transaction.transactionId}
                      </td>
                      <td className="px-5 py-4 text-[#526B61]">
                        {transaction.patientName}
                      </td>
                      <td className="px-5 py-4 text-[#526B61]">
                        {transaction.provider.toUpperCase()}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#82958D]">
                        {formatDate(transaction.createdAt)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#173E37]">
                        {formatCurrency(transaction.amountMinor)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${
                            transactionStatusStyles[transaction.status] ??
                            "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {transaction.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#EDF2EF] md:hidden">
              {overview.recentTransactions.map((transaction) => (
                <div key={transaction.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-all text-sm font-bold text-[#173E37]">
                        {transaction.transactionId}
                      </p>
                      <p className="mt-1 truncate text-xs text-[#82958D]">
                        {transaction.patientName}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${
                        transactionStatusStyles[transaction.status] ??
                        "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {transaction.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-[#82958D]">
                    <span>{transaction.provider.toUpperCase()}</span>
                    <span>{formatDate(transaction.createdAt)}</span>
                  </div>

                  <p className="text-sm font-bold text-[#08796D]">
                    {formatCurrency(transaction.amountMinor)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Last updated */}
      <p className="text-right text-[11px] text-[#91A39B]">
        Last updated: {formatDate(overview.generatedAt)}
      </p>
    </div>
  );
}
