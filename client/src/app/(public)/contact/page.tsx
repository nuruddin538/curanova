"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  HeartPulse,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";

import {
  getPublicSettings,
  type PublicPlatformSettings,
} from "@/lib/api/public-settings";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const DEFAULT_SETTINGS: PublicPlatformSettings = {
  platformName: "CuraNova",
  supportEmail: "support@curanova.com",
  supportPhone: "",
  supportAddress: "",
  supportHours: "",
  healthDisclaimer:
    "CuraNova provides general health information and does not replace professional medical advice, diagnosis, or treatment. In an emergency, contact your local emergency service.",
  bookingPolicy: "",
};

interface TicketResponse {
  success: boolean;
  message: string;
  data?: {
    ticketId: string;
    status: string;
    createdAt: string;
  };
}

const initialForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

export default function ContactPage() {
  const [settings, setSettings] =
    useState<PublicPlatformSettings>(DEFAULT_SETTINGS);

  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    getPublicSettings()
      .then((response) => {
        if (active && response.success && response.data?.settings) {
          setSettings(response.data.settings);
        }
      })
      .catch((error: unknown) => {
        console.error("Unable to load contact page settings:", error);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsSubmitting(true);
    setSuccessMessage("");
    setErrorMessage("");
    setTicketId("");

    try {
      const response = await fetch(`${API_BASE_URL}/contact/tickets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = (await response.json()) as TicketResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to submit your request.");
      }

      setSuccessMessage(result.message);
      setTicketId(result.data?.ticketId ?? "");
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
    <main className="overflow-hidden bg-[#f8faf9] text-slate-800">
      <section className="relative isolate overflow-hidden bg-[#073b35]">
        <div className="absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 -z-10 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              <MessageSquare size={15} />
              Contact {settings.platformName}
            </span>

            <h1 className="mt-7 font-serif text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
              We&apos;re Here to
              <span className="block text-emerald-300">Help You.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-emerald-50/80 sm:text-lg">
              Have a question, need technical assistance, or want to learn more
              about {settings.platformName}? Send us a message and our support
              team can review your request.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 text-sm text-emerald-50/90">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={17} />
                Support requests
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldAlert size={17} />
                Patient-focused platform
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <article className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="inline-flex rounded-2xl bg-emerald-50 p-3 text-emerald-800">
              <Mail size={25} />
            </div>
            <h2 className="mt-5 text-lg font-bold text-slate-900">
              Email Support
            </h2>
            <p className="mt-3 break-words text-sm leading-7 text-slate-600">
              Contact our support team by email.
            </p>
            {settings.supportEmail ? (
              <a
                href={`mailto:${settings.supportEmail}`}
                className="mt-4 inline-block break-all text-sm font-semibold text-emerald-800 hover:underline"
              >
                {settings.supportEmail}
              </a>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Email information unavailable.
              </p>
            )}
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="inline-flex rounded-2xl bg-emerald-50 p-3 text-emerald-800">
              <Phone size={25} />
            </div>
            <h2 className="mt-5 text-lg font-bold text-slate-900">
              Phone Support
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Reach our support team using the official contact number.
            </p>
            {settings.supportPhone ? (
              <a
                href={`tel:${settings.supportPhone.replace(/[^\d+]/g, "")}`}
                className="mt-4 inline-block text-sm font-semibold text-emerald-800 hover:underline"
              >
                {settings.supportPhone}
              </a>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Phone information unavailable.
              </p>
            )}
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="inline-flex rounded-2xl bg-emerald-50 p-3 text-emerald-800">
              <Clock3 size={25} />
            </div>
            <h2 className="mt-5 text-lg font-bold text-slate-900">
              Support Hours
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Our published support availability.
            </p>
            <p className="mt-4 text-sm font-semibold text-emerald-800">
              {settings.supportHours || "Please contact us for availability."}
            </p>
          </article>
        </div>

        {settings.supportAddress && (
          <div className="mt-6 flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6">
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
              <MapPin size={22} />
            </span>
            <div>
              <h3 className="font-bold text-slate-900">Support Address</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {settings.supportAddress}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
            Get In Touch
          </span>

          <h2 className="mt-4 font-serif text-3xl text-slate-900 sm:text-4xl">
            Let&apos;s Start a Conversation.
          </h2>

          <p className="mt-5 text-sm leading-8 text-slate-600 sm:text-base">
            Whether you have a question about appointments, accounts, platform
            features, or partnerships, send us the details.
          </p>

          <div className="mt-9 rounded-3xl bg-[#073b35] p-7 text-white sm:p-8">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-3 text-emerald-200">
                <HeartPulse size={25} />
              </div>
              <h3 className="text-lg font-bold">Need Medical Assistance?</h3>
            </div>

            <p className="mt-5 text-sm leading-7 text-emerald-50/80">
              For medical advice, Bangladesh&apos;s government health helpline
              provides access to health-related guidance.
            </p>

            <a
              href="tel:16263"
              className="mt-6 flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 p-4 transition hover:bg-white/15"
            >
              <div>
                <p className="text-xs text-emerald-200">Health Batayon</p>
                <p className="mt-1 text-2xl font-bold tracking-wider">16263</p>
              </div>
              <Phone size={23} className="text-emerald-200" />
            </a>

            <p className="mt-3 text-xs leading-6 text-emerald-100/60">
              This is a government health helpline, not a{" "}
              {settings.platformName}
              customer support number.
            </p>
          </div>

          <div className="mt-5 rounded-3xl border border-red-100 bg-red-50 p-7">
            <div className="flex items-center gap-3 text-red-700">
              <ShieldAlert size={25} />
              <h3 className="text-lg font-bold">Emergency Assistance</h3>
            </div>

            <p className="mt-4 text-sm leading-7 text-red-800/80">
              If you are facing an immediate emergency, do not wait for a
              response from this website.
            </p>

            <a
              href="tel:999"
              className="mt-5 inline-flex items-center gap-3 rounded-xl bg-red-600 px-5 py-3 text-white transition hover:bg-red-700"
            >
              <Phone size={18} />
              <span className="font-bold">Call 999</span>
              <ArrowRight size={16} />
            </a>

            <p className="mt-3 text-xs leading-6 text-red-700/70">
              Bangladesh National Emergency Service.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Contact Form
            </span>
            <h2 className="mt-3 font-serif text-3xl text-slate-900">
              Send Us a Message
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              Complete the form below to create a support ticket.
            </p>
          </div>

          {successMessage && (
            <div
              role="status"
              className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
            >
              <div className="flex items-start gap-3 text-emerald-800">
                <CheckCircle2 size={21} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">{successMessage}</p>
                  {ticketId && (
                    <p className="mt-2 break-all text-xs">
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
              className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => handleChange("name", event.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) =>
                    handleChange("email", event.target.value)
                  }
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="mb-2 block text-sm font-semibold text-slate-700"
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
                placeholder="How can we help you?"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                minLength={10}
                maxLength={5000}
                rows={6}
                value={form.message}
                onChange={(event) =>
                  handleChange("message", event.target.value)
                }
                placeholder="Write your message here..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
              />
              <p className="mt-2 text-right text-xs text-slate-400">
                {form.message.length}/5000
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-4 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={17} />
                  Submit Support Request
                </>
              )}
            </button>

            <p className="text-center text-xs leading-6 text-slate-400">
              Please do not include passwords, payment credentials, or
              unnecessary sensitive medical information.
            </p>
          </form>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-6 md:grid-cols-2 md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
                Find Healthcare
              </span>
              <h2 className="mt-4 font-serif text-3xl text-slate-900 sm:text-4xl">
                Explore Healthcare Locations
              </h2>
            </div>

            <p className="text-sm leading-7 text-slate-600">
              Explore healthcare facilities in Bangladesh. This map is a general
              location search and does not represent a {settings.platformName}
              office or verified partner location.
            </p>
          </div>

          <div className="mt-9 overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
            <iframe
              title="Explore healthcare locations in Bangladesh"
              src="https://maps.google.com/maps?q=hospitals%20in%20Bangladesh&t=&z=6&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="420"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block w-full"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin size={15} />
              Bangladesh healthcare locations
            </p>

            <a
              href="https://www.google.com/maps/search/hospitals+in+Bangladesh/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              Open Google Maps
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-7 rounded-3xl bg-[#e8f3ed] p-8 text-center sm:p-12 md:flex-row md:text-left">
          <div>
            <div className="flex items-center justify-center gap-2 text-emerald-800 md:justify-start">
              <Stethoscope size={20} />
              <span className="text-xs font-bold uppercase tracking-[0.15em]">
                {settings.platformName} Healthcare
              </span>
            </div>
            <h2 className="mt-4 font-serif text-3xl text-slate-900">
              Looking for a Doctor?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Discover medical specialists and explore available healthcare
              services.
            </p>
          </div>

          <Link
            href="/doctors"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-800 px-6 py-4 text-sm font-bold text-white transition hover:bg-emerald-900"
          >
            Explore Doctors
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
