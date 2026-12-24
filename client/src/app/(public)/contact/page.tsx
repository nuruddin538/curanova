"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Headphones,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const initialForm: ContactForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

export default function ContactPage() {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (field: keyof ContactForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage("");
    setSuccessMessage("");
    setTicketId("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");
    setTicketId("");

    try {
      const response = await fetch(`${API_BASE_URL}/support/tickets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const validationErrors = result.errors?.fieldErrors;

        const firstFieldError =
          validationErrors &&
          Object.values(validationErrors).flat().find(Boolean);

        throw new Error(
          typeof firstFieldError === "string"
            ? firstFieldError
            : result.message || "Unable to submit your request."
        );
      }

      setSuccessMessage(result.message);
      setTicketId(result.data.ticketId);
      setForm(initialForm);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#073f39]">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-emerald-100">
              <MessageCircle size={16} />
              Contact CuraNova
            </span>

            <h1 className="mt-7 font-serif text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
              We&apos;re Here to
              <span className="block italic text-emerald-300">Help You.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-emerald-50/80 sm:text-lg">
              Have a question about appointments, consultations, or your
              account? Send us a message and our support team will be able to
              review your request.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 text-sm text-emerald-50/80">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={17} />
                Secure request submission
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock3 size={17} />
                Support request tracking ID
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Contact details and form */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-24">
        <div>
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Get in Touch
          </span>

          <h2 className="mt-4 font-serif text-3xl leading-tight text-slate-900 sm:text-4xl">
            Let&apos;s Start a Conversation
          </h2>

          <p className="mt-5 leading-8 text-slate-600">
            Contact us for platform-related questions, technical assistance,
            appointment support, or general inquiries.
          </p>

          <div className="mt-10 space-y-5">
            <article className="flex gap-4 rounded-2xl border border-slate-200 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Mail size={22} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">Email Support</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Submit your email address through the contact form. We will
                  have your contact details with the request.
                </p>
              </div>
            </article>

            <article className="flex gap-4 rounded-2xl border border-slate-200 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Headphones size={22} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">
                  Platform Support
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  For account, booking, payment, and technical questions, submit
                  a support request.
                </p>
                <span className="mt-2 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                  Support hotline not yet configured
                </span>
              </div>
            </article>

            <article className="flex gap-4 rounded-2xl border border-slate-200 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <MapPin size={22} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">Service Region</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  CuraNova is being developed as a digital healthcare platform
                  for patients and healthcare professionals.
                </p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Bangladesh"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Explore Bangladesh on Maps
                  <ArrowRight size={15} />
                </a>
              </div>
            </article>
          </div>

          {/* Emergency */}
          <article className="mt-7 rounded-3xl border border-red-200 bg-red-50 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <ShieldAlert size={23} />
              </div>

              <div>
                <h3 className="font-semibold text-red-900">
                  Medical Emergency?
                </h3>
                <p className="mt-1 text-xs text-red-800">
                  Do not use this contact form for emergencies.
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-7 text-red-900/80">
              If you are in Bangladesh and need urgent police, ambulance, or
              fire service assistance, contact the National Emergency Service.
            </p>

            <a
              href="tel:999"
              className="mt-5 inline-flex items-center gap-3 rounded-xl bg-red-700 px-5 py-3 font-semibold text-white transition hover:bg-red-800"
            >
              <Phone size={18} />
              Call Emergency 999
            </a>

            <p className="mt-3 text-xs leading-5 text-red-800/80">
              This is Bangladesh&apos;s national emergency service, not a
              CuraNova-operated medical hotline.
            </p>
          </article>
        </div>

        {/* Contact Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_70px_-35px_rgba(15,23,42,0.25)] sm:p-9">
          <div>
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
              Send a Message
            </span>

            <h2 className="mt-3 text-2xl font-semibold text-slate-900">
              How Can We Help?
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-600">
              Complete the form below. Your request will be saved securely as a
              support ticket.
            </p>
          </div>

          {successMessage && (
            <div
              role="status"
              className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={22}
                  className="mt-0.5 shrink-0 text-emerald-700"
                />

                <div>
                  <p className="font-semibold text-emerald-900">
                    Request Submitted
                  </p>
                  <p className="mt-1 text-sm leading-6 text-emerald-800">
                    {successMessage}
                  </p>

                  {ticketId && (
                    <p className="mt-3 break-all rounded-lg bg-white px-3 py-2 text-xs font-medium text-emerald-900">
                      Ticket ID: {ticketId}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-7 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.name}
                  onChange={(event) => handleChange("name", event.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>

                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={form.email}
                  onChange={(event) =>
                    handleChange("email", event.target.value)
                  }
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Subject
              </label>

              <input
                id="contact-subject"
                name="subject"
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={form.subject}
                onChange={(event) =>
                  handleChange("subject", event.target.value)
                }
                placeholder="What is your message about?"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Message
              </label>

              <textarea
                id="contact-message"
                name="message"
                required
                minLength={10}
                maxLength={5000}
                rows={7}
                value={form.message}
                onChange={(event) =>
                  handleChange("message", event.target.value)
                }
                placeholder="Tell us how we can help..."
                className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-7 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
              />

              <p className="mt-2 text-right text-xs text-slate-400">
                {form.message.length}/5000 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-4 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Submitting Request...
                </>
              ) : (
                <>
                  Submit Support Request
                  <Send size={18} />
                </>
              )}
            </button>

            <p className="text-center text-xs leading-6 text-slate-500">
              Please do not include passwords, payment card details, or
              unnecessary sensitive medical information in this form.
            </p>
          </form>
        </div>
      </section>

      {/* Map */}
      <section className="bg-[#f5faf8] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mb-8 max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
              Our Service Region
            </span>

            <h2 className="mt-3 font-serif text-3xl text-slate-900 sm:text-4xl">
              Healthcare Without Boundaries
            </h2>

            <p className="mt-4 text-sm leading-7 text-slate-600">
              This map shows Bangladesh as a general geographic reference. It
              does not represent a CuraNova office or clinic address.
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <iframe
              title="Map of Bangladesh"
              src="https://www.google.com/maps?q=Bangladesh&output=embed"
              width="100%"
              height="380"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block w-full"
            />
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-7 rounded-3xl bg-emerald-50 p-8 sm:p-10 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif text-3xl text-slate-900">
              Looking for a Healthcare Specialist?
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              Explore available medical specialists and find a consultation
              option that suits your needs.
            </p>
          </div>

          <Link
            href="/doctors"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-6 py-4 font-semibold text-white transition hover:bg-emerald-800"
          >
            Find a Doctor
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
