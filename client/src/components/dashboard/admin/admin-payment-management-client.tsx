"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Eye,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  getAdminPaymentDetails,
  getAdminPayments,
  type AdminPayment,
  type AdminPaymentProvider,
  type AdminPaymentStatus,
} from "@/lib/api/admin-payments";

const STATUS_OPTIONS = [
  "initiated",
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
] as const;

const statusStyles: Record<AdminPaymentStatus, string> = {
  initiated: "bg-slate-100 text-slate-700",
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-700",
  refunded: "bg-purple-100 text-purple-800",
};

function formatMoney(amountMinor: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getPatient(payment: AdminPayment) {
  return typeof payment.patientId === "string" ? null : payment.patientId;
}

function getAppointment(payment: AdminPayment) {
  return typeof payment.appointmentId === "string"
    ? null
    : payment.appointmentId;
}

function StatusBadge({ status }: { status: AdminPaymentStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}

function PaymentDetailsModal({
  payment,
  onClose,
}: {
  payment: AdminPayment;
  onClose: () => void;
}) {
  const patient = getPatient(payment);
  const appointment = getAppointment(payment);

  const details = [
    ["Transaction ID", payment.tranId],
    ["Validation ID", payment.valId || "—"],
    ["Receipt number", payment.receiptNumber || "—"],
    ["Provider", payment.provider],
    ["Payment status", payment.status],
    ["Amount", formatMoney(payment.amountMinor, payment.currency)],
    ["Currency", payment.currency],
    ["Booking reference", appointment?.bookingReference || "—"],
    ["Appointment status", appointment?.status || "—"],
    ["Payment status (appointment)", appointment?.paymentStatus || "—"],
    ["Consultation mode", appointment?.consultationMode || "—"],
    ["Appointment date", formatDate(appointment?.appointmentDate)],
    ["Patient name", patient?.name || "—"],
    ["Patient email", patient?.email || "—"],
    ["Patient phone", patient?.phoneNumber || "—"],
    ["Created at", formatDate(payment.createdAt)],
    ["Last updated", formatDate(payment.updatedAt)],
    ["Paid at", formatDate(payment.paidAt)],
    ["Failed at", formatDate(payment.failedAt)],
    ["Cancelled at", formatDate(payment.cancelledAt)],
    ["Refunded at", formatDate(payment.refundedAt)],
  ];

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
        aria-labelledby="payment-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-5 py-4">
          <div>
            <h2
              id="payment-details-title"
              className="text-lg font-bold text-slate-900"
            >
              Payment details
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Transaction information and payment history
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Payment amount</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatMoney(payment.amountMinor, payment.currency)}
            </p>
            <div className="mt-3">
              <StatusBadge status={payment.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div
                key={label}
                className="min-w-0 rounded-lg border border-slate-100 p-3"
              >
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 break-words text-sm font-semibold capitalize text-slate-800">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
            Payment status is controlled by verified payment gateway responses.
            This admin view does not manually modify transaction status.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPaymentManagementClient() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(
    null
  );

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [provider, setProvider] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const result = await getAdminPayments({
          page,
          limit: 10,
          search: search.trim(),
          status,
          provider,
        });

        if (signal?.aborted) return;

        setPayments(result.data.payments);
        setTotal(result.data.pagination.total);
        setTotalPages(Math.max(1, result.data.pagination.totalPages));
      } catch (err) {
        if (signal?.aborted) return;

        const message =
          err instanceof Error ? err.message : "Unable to load payments.";

        setError(message);
        setPayments([]);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, search, status, provider]
  );

  useEffect(() => {
    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      void loadPayments(controller.signal);
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [loadPayments]);

  const handleViewDetails = async (paymentId: string) => {
    try {
      const result = await getAdminPaymentDetails(paymentId);
      setSelectedPayment(result.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load payment details."
      );
    }
  };

  const handleRefresh = () => {
    void loadPayments();
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setProvider("");
    setPage(1);
  };

  const hasFilters = Boolean(search || status || provider);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review transactions and payment records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total transactions
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {total.toLocaleString("en-BD")}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <CreditCard size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Current page</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {page} / {totalPages}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <Eye size={22} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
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
              placeholder="Search transaction, receipt or validation ID..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm capitalize outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={provider}
            onChange={(event) => {
              setProvider(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm capitalize outline-none focus:border-blue-500"
          >
            <option value="">All providers</option>
            <option value="sslcommerz">SSLCommerz</option>
            <option value="bkash">bKash</option>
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
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-900">Transaction history</h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest payment records appear first.
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {total.toLocaleString("en-BD")} records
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
        ) : payments.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center">
            <CreditCard size={30} className="text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              No payment records found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Transaction</th>
                    <th className="px-5 py-3 font-semibold">Patient</th>
                    <th className="px-5 py-3 font-semibold">Provider</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((payment) => {
                    const patient = getPatient(payment);
                    const appointment = getAppointment(payment);

                    return (
                      <tr key={payment._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="max-w-48 truncate font-semibold text-slate-800">
                            {payment.tranId}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {appointment?.bookingReference ||
                              "No booking reference"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-800">
                            {patient?.name || "Unknown patient"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {patient?.email || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-medium capitalize text-slate-700">
                            {payment.provider}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {formatMoney(payment.amountMinor, payment.currency)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={payment.status} />
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-slate-500">
                          {formatDate(payment.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => void handleViewDetails(payment._id)}
                            aria-label="View payment details"
                            className="rounded-lg p-2 text-blue-700 transition hover:bg-blue-50"
                          >
                            <Eye size={17} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {payments.map((payment) => {
                const patient = getPatient(payment);
                const appointment = getAppointment(payment);

                return (
                  <div key={payment._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-bold text-slate-900">
                          {payment.tranId}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {appointment?.bookingReference ||
                            "No booking reference"}
                        </p>
                      </div>
                      <StatusBadge status={payment.status} />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Patient</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {patient?.name || "Unknown patient"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Provider</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {payment.provider}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Amount</p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {formatMoney(payment.amountMinor, payment.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Date</p>
                        <p className="mt-1 text-slate-700">
                          {formatDate(payment.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleViewDetails(payment._id)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Eye size={16} />
                      View details
                    </button>
                  </div>
                );
              })}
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

      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
        />
      )}
    </div>
  );
}
