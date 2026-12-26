"use client";

import { useState } from "react";
import Link from "next/link";

import { ArrowLeft, ShieldCheck, CreditCard, LockKeyhole } from "lucide-react";

import { toast } from "sonner";

import { initiateAppointmentPayment } from "@/lib/api/payments";

interface PaymentCheckoutClientProps {
  appointmentId: string;
}

export default function PaymentCheckoutClient({
  appointmentId,
}: PaymentCheckoutClientProps) {
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    if (!appointmentId) {
      toast.error(
        "Appointment ID is missing. Return to your appointments and try again."
      );
      return;
    }

    try {
      setLoading(true);

      const result = await initiateAppointmentPayment(appointmentId);

      window.location.assign(result.data.gatewayUrl);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not start payment."
      );

      setLoading(false);
    }
  };

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link
          href="/dashboard/patient/appointments"
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={16} />
          Back to appointments
        </Link>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <CreditCard size={26} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Secure appointment payment
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            You will be redirected to SSLCommerz to complete your consultation
            payment. Your appointment is confirmed only after the payment is
            verified by our server.
          </p>

          <div className="mt-6 rounded-2xl bg-slate-50 p-4">
            <p className="break-all text-xs text-slate-500">Appointment ID</p>

            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {appointmentId || "Not provided"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handlePayment()}
            disabled={loading || !appointmentId}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LockKeyhole size={17} />

            {loading
              ? "Connecting to SSLCommerz..."
              : "Continue to secure payment"}
          </button>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-emerald-600" />
            Secure checkout powered by SSLCommerz
          </div>
        </section>
      </div>
    </main>
  );
}
