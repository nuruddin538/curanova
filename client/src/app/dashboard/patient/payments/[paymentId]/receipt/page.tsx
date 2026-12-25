"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Printer,
  ReceiptText,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  getMyPaymentReceipt,
  type PaymentReceipt,
} from "@/lib/api/patient-dashboard";

function formatCurrency(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(date: string | null) {
  if (!date) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function ReceiptLoading() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50">
      <div className="text-center">
        <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-teal-700" />
        <p className="mt-3 text-sm text-slate-500">Loading your receipt...</p>
      </div>
    </main>
  );
}

function PatientPaymentReceiptContent() {
  const params = useParams<{ paymentId: string }>();
  const router = useRouter();

  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);

  const paymentId = params.paymentId;

  useEffect(() => {
    let mounted = true;

    async function loadReceipt() {
      try {
        if (!paymentId) {
          throw new Error("Payment ID is missing.");
        }

        const response = await getMyPaymentReceipt(paymentId);

        if (mounted) {
          setReceipt(response.data);
        }
      } catch (error) {
        if (mounted) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not load payment receipt."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadReceipt();

    return () => {
      mounted = false;
    };
  }, [paymentId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <ReceiptLoading />;
  }

  if (!receipt) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <ReceiptText className="mx-auto h-12 w-12 text-slate-300" />

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Receipt unavailable
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            This receipt could not be found or is not available for this
            account.
          </p>

          <button
            type="button"
            onClick={() => router.back()}
            className="mt-6 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Go back
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center print:hidden">
          <Link
            href="/dashboard/patient/payments"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-700"
          >
            <ArrowLeft size={17} />
            Back to payments
          </Link>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <Printer size={17} />
            Print / Save as PDF
          </button>
        </div>

        <article
          id="payment-receipt"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none"
        >
          <div className="bg-teal-800 px-6 py-8 text-white sm:px-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold tracking-widest text-teal-100">
                  CURANOVA
                </p>

                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                  Payment Receipt
                </h1>

                <p className="mt-2 text-sm text-teal-100">
                  Official consultation payment record
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-xl bg-white/10 px-4 py-3">
                <CheckCircle2 size={22} />

                <div>
                  <p className="text-xs text-teal-100">Payment status</p>
                  <p className="font-bold capitalize">{receipt.status}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8 px-6 py-8 sm:px-10">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Receipt number
                </p>
                <p className="mt-2 break-all font-bold text-slate-900">
                  {receipt.receiptNumber}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Transaction ID
                </p>
                <p className="mt-2 break-all font-semibold text-slate-800">
                  {receipt.transactionId}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Payment date
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {formatDate(receipt.paidAt ?? receipt.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Payment provider
                </p>
                <p className="mt-2 text-sm font-semibold capitalize text-slate-800">
                  {receipt.provider}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-7">
              <h2 className="text-base font-bold text-slate-900">
                Patient information
              </h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">Patient name</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {receipt.patient.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Email address</p>
                  <p className="mt-1 break-all font-semibold text-slate-800">
                    {receipt.patient.email}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-7">
              <h2 className="text-base font-bold text-slate-900">
                Consultation information
              </h2>

              {receipt.appointment ? (
                <div className="mt-4 rounded-xl border border-slate-200 p-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-400">
                        Booking reference
                      </p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {receipt.appointment.bookingReference}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Doctor</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {receipt.appointment.doctorName}
                      </p>

                      {receipt.appointment.doctorTitle && (
                        <p className="mt-1 text-xs text-slate-500">
                          {receipt.appointment.doctorTitle}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Appointment date</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDate(receipt.appointment.appointmentDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Consultation mode
                      </p>
                      <p className="mt-1 font-semibold capitalize text-slate-800">
                        {receipt.appointment.consultationMode.replace("-", " ")}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Appointment information is unavailable.
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">Total amount paid</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Currency: {receipt.currency}
                  </p>
                </div>

                <p className="text-2xl font-extrabold text-teal-800 sm:text-3xl">
                  {formatCurrency(receipt.amountMinor, receipt.currency)}
                </p>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-300 pt-6 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Thank you for choosing CuraNova.
              </p>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                This is a computer-generated payment receipt. No physical
                signature is required.
              </p>
            </div>
          </div>
        </article>

        <p className="mt-5 text-center text-xs text-slate-400 print:hidden">
          You can use your browser&apos;s Print dialog to save this receipt as a
          PDF.
        </p>
      </div>
    </main>
  );
}

export default function PatientPaymentReceiptPage() {
  return (
    <Suspense fallback={<ReceiptLoading />}>
      <PatientPaymentReceiptContent />
    </Suspense>
  );
}
