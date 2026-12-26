import Link from "next/link";

import { CheckCircle2, XCircle, AlertCircle } from "lucide-react";

type Result = "success" | "fail" | "cancel";

const content: Record<
  Result,
  {
    title: string;
    description: string;
    Icon: typeof CheckCircle2;
    iconClass: string;
  }
> = {
  success: {
    title: "Payment verified successfully",
    description:
      "Your payment has been verified by CuraNova. Your appointment confirmation is available in your patient dashboard.",
    Icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600",
  },

  fail: {
    title: "Payment was not completed",
    description:
      "The transaction could not be verified as successful. Your appointment has not been confirmed. You can return to appointments and try again if the booking is still active.",
    Icon: XCircle,
    iconClass: "bg-rose-50 text-rose-600",
  },

  cancel: {
    title: "Payment cancelled",
    description:
      "You cancelled the checkout. No successful payment was recorded and your appointment remains unpaid.",
    Icon: AlertCircle,
    iconClass: "bg-amber-50 text-amber-600",
  },
};

interface PaymentResultProps {
  result: Result;
  transactionId?: string;
}

export default function PaymentResult({
  result,
  transactionId,
}: PaymentResultProps) {
  const item = content[result];
  const Icon = item.Icon;

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${item.iconClass}`}
        >
          <Icon size={32} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">{item.title}</h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {item.description}
        </p>

        {transactionId ? (
          <div className="mt-6 rounded-xl bg-slate-50 p-4 text-left">
            <p className="text-xs text-slate-500">Transaction ID</p>

            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {transactionId}
            </p>
          </div>
        ) : null}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link
            href="/dashboard/patient/appointments"
            className="rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            My appointments
          </Link>

          <Link
            href="/dashboard/patient/payments"
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Payment history
          </Link>
        </div>
      </section>
    </main>
  );
}
