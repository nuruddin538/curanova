"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ReceiptText,
  CreditCard,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import {
  getMyPayments,
  type PatientPayment,
  type Pagination,
} from "@/lib/api/patient-dashboard";

const paymentStatusStyles: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  initiated: "bg-blue-50 text-blue-700 ring-blue-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  cancelled: "bg-gray-100 text-gray-700 ring-gray-200",
  refunded: "bg-violet-50 text-violet-700 ring-violet-200",
};

function formatCurrency(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsedDate);
}

export default function PatientPaymentsPage() {
  const [payments, setPayments] = useState<PatientPayment[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch payments whenever the current page changes.
  useEffect(() => {
    let isActive = true;

    getMyPayments(page, 10)
      .then((response) => {
        if (!isActive) return;

        setPayments(response.data);
        setPagination(response.pagination ?? null);
      })
      .catch((error: unknown) => {
        if (!isActive) return;

        toast.error(
          error instanceof Error
            ? error.message
            : "Could not load payment history."
        );
      })
      .finally(() => {
        if (!isActive) return;

        setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [page]);

  // Refresh payments manually.
  const handleRefresh = async () => {
    try {
      setRefreshing(true);

      const response = await getMyPayments(page, 10);

      setPayments(response.data);
      setPagination(response.pagination ?? null);

      toast.success("Payment history refreshed.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not refresh payment history."
      );
    } finally {
      setRefreshing(false);
    }
  };

  // Change pagination page.
  const handlePageChange = (nextPage: number) => {
    if (
      nextPage < 1 ||
      nextPage > (pagination?.totalPages ?? 1) ||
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
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              PATIENT DASHBOARD
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Payment History
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review your consultation payments and receipts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : payments.length === 0 ? (
          /* Empty state */
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <Wallet className="mx-auto h-12 w-12 text-slate-300" />

            <h2 className="mt-4 text-lg font-bold text-slate-800">
              No payment records
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Your completed transactions will appear here.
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
            {/* Payment list */}
            <div className="space-y-4">
              {payments.map((payment) => (
                <article
                  key={payment.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                        <CreditCard size={22} />
                      </div>

                      <div className="min-w-0">
                        <h2 className="font-bold text-slate-900">
                          {formatCurrency(
                            payment.amountMinor,
                            payment.currency
                          )}
                        </h2>

                        <p className="mt-1 break-all text-xs text-slate-500">
                          Transaction: {payment.transactionId}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                        paymentStatusStyles[payment.status] ??
                        paymentStatusStyles.pending
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-400">Payment provider</p>

                      <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                        {payment.provider}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Transaction date</p>

                      <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <CalendarDays size={15} className="text-teal-700" />
                        {formatDate(payment.paidAt ?? payment.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Booking reference
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {payment.appointment?.bookingReference ?? "—"}
                      </p>
                    </div>
                  </div>

                  {/* Receipt */}
                  {payment.status === "paid" && (
                    <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                      <p className="text-xs text-slate-500">
                        Receipt:{" "}
                        <span className="font-semibold text-slate-700">
                          {payment.receiptNumber ?? payment.transactionId}
                        </span>
                      </p>

                      <Link
                        href={`/dashboard/patient/payments/${payment.id}/receipt`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                      >
                        <ReceiptText size={16} />
                        View receipt
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ·{" "}
                  {pagination.total} transactions
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => handlePageChange(page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={loading || page >= pagination.totalPages}
                    onClick={() => handlePageChange(page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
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
