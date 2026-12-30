"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  LifeBuoy,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { apiRequest } from "@/lib/services/api";

interface CreateTicketResponse {
  success: boolean;
  message: string;
  data: { ticketId: string; status: string; createdAt: string };
}

export default function SupportTicketForm() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmittedTicketId("");

    try {
      const result = await apiRequest<CreateTicketResponse>(
        "/support/tickets",
        {
          method: "POST",
          body: { subject: subject.trim(), message: message.trim() },
        }
      );

      setSubmittedTicketId(result.data.ticketId);
      setSubject("");
      setMessage("");
      toast.success("Support ticket submitted successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your support ticket."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-[calc(100dvh-72px)] bg-[#F2F7F5] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#477268] transition hover:text-[#075B53]"
        >
          <ArrowLeft size={16} /> Back to dashboard
        </Link>

        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073B3A] via-[#075B53] to-[#0B806C] p-7 text-white shadow-xl sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-emerald-200/10 blur-3xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-50">
              <LifeBuoy size={15} /> CURANOVA SUPPORT
            </span>
            <h1 className="mt-5 font-serif text-3xl font-bold leading-tight sm:text-4xl">
              How can we help you?
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/85 sm:text-base">
              Tell our support team what happened. Your request will be securely
              linked to your signed-in account and reviewed by the CuraNova
              team.
            </p>
          </div>
        </section>

        {submittedTicketId && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-semibold">Your ticket has been created.</p>
              <p className="mt-1 text-sm">
                Ticket reference:{" "}
                <span className="font-mono font-semibold">
                  {submittedTicketId}
                </span>
              </p>
              <p className="mt-1 text-sm text-emerald-800">
                You can close this page. The ticket is now available in the
                Admin Support Tickets dashboard.
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#DCEAE3] bg-white p-5 shadow-sm sm:p-8"
        >
          <div className="mb-7 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#E8F7F0] text-[#08796D]">
              <LifeBuoy size={22} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#173E37]">
                Create a support ticket
              </h2>
              <p className="mt-1 text-sm text-[#78938A]">
                Fields marked required must be completed.
              </p>
            </div>
          </div>

          <label
            htmlFor="support-subject"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Subject
          </label>
          <input
            id="support-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            minLength={3}
            maxLength={150}
            required
            placeholder="e.g. I need help with an appointment"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0B806C] focus:ring-4 focus:ring-emerald-50"
          />

          <label
            htmlFor="support-message"
            className="mb-2 mt-6 block text-sm font-semibold text-slate-700"
          >
            Describe your issue
          </label>
          <textarea
            id="support-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            minLength={10}
            maxLength={5000}
            required
            rows={7}
            placeholder="Explain what you need help with. Include relevant appointment or payment references, but never share your password or verification codes."
            className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0B806C] focus:ring-4 focus:ring-emerald-50"
          />

          <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#0B806C]" />
            Your account identity and role are attached automatically. Do not
            include passwords, OTPs or other confidential credentials.
          </div>

          <div className="mt-7 flex justify-end">
            <button
              type="submit"
              disabled={
                submitting ||
                subject.trim().length < 3 ||
                message.trim().length < 10
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08796D] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#075B53] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} />{" "}
              {submitting ? "Submitting..." : "Submit support ticket"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
