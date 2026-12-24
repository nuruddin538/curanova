import Link from "next/link";
import {
  HeartPulse,
  ArrowUpRight,
  MapPin,
  Mail,
  ShieldCheck,
} from "lucide-react";
import CurrentYear from "./current-year";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/find-specialists" },
  { label: "Clinics", href: "/clinics" },
  { label: "Departments", href: "/departments" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About Us", href: "/about" },
];

const patientLinks = [
  { label: "AI Health Assistant", href: "/ai-assistant" },
  { label: "My Appointments", href: "/appointments" },
  { label: "My Profile", href: "/profile" },
  { label: "Contact Support", href: "/contact" },
  { label: "Login", href: "/login" },
  { label: "Create Account", href: "/register" },
];

function XLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M18.901 1.153h3.68l-8.04 9.19 9.46 12.504h-7.406l-5.8-7.584-6.635 7.584H.478l8.6-9.83L0 1.153h7.594l5.243 6.932zm-1.29 19.493h2.039L6.486 3.24H4.298z" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#F7FBF9]">
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-16 sm:px-8 lg:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:gap-10">
          {/* Brand */}
          <div>
            <Link
              href="/"
              aria-label="CuraNova Home"
              className="inline-flex items-center gap-2.5"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <HeartPulse size={25} strokeWidth={2.3} />
              </span>

              <span className="text-2xl font-bold tracking-tight text-slate-950">
                Cura<span className="text-emerald-600">Nova</span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-600">
              Connecting you with trusted healthcare professionals. Discover
              specialists, book consultations, and manage your healthcare
              journey with confidence.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit X"
                className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-900 hover:bg-slate-900 hover:text-white"
              >
                <XLogo />
              </a>

              <span className="text-sm text-slate-500">
                Follow CuraNova on X
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Quick Links
            </h3>

            <ul className="mt-6 space-y-3.5">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1 text-sm text-slate-600 transition hover:text-emerald-700"
                  >
                    {link.label}
                    <ArrowUpRight
                      size={13}
                      className="opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Patient Resources */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Patient Resources
            </h3>

            <ul className="mt-6 space-y-3.5">
              {patientLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1 text-sm text-slate-600 transition hover:text-emerald-700"
                  >
                    {link.label}
                    <ArrowUpRight
                      size={13}
                      className="opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Get In Touch
            </h3>

            <p className="mt-6 text-sm leading-7 text-slate-600">
              Need help with appointments or your healthcare journey? Our
              support team is here to help.
            </p>

            <div className="mt-5 space-y-4">
              <Link
                href="/contact"
                className="flex items-center gap-3 text-sm text-slate-600 transition hover:text-emerald-700"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Mail size={17} />
                </span>
                Contact Support
              </Link>

              <div className="flex items-center gap-3 text-sm text-slate-600">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <MapPin size={17} />
                </span>
                Healthcare, made accessible.
              </div>
            </div>
          </div>
        </div>

        {/* Medical Disclaimer */}
        <div className="mt-14 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck size={21} className="mt-0.5 shrink-0 text-amber-700" />

            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Important Health Disclaimer
              </h3>

              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
                CuraNova provides a platform for discovering healthcare
                professionals and accessing digital healthcare services.
                Information provided by our AI Health Assistant is for general
                informational and preliminary guidance purposes only. It does
                not constitute a medical diagnosis or replace professional
                medical advice, examination, or treatment. Always consult a
                qualified healthcare professional for medical concerns. In an
                emergency, contact your local emergency services immediately.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-9 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-7 text-center sm:flex-row sm:text-left">
          <p className="text-xs leading-6 text-slate-500 sm:text-sm">
            © <CurrentYear /> CuraNova. All rights reserved.
          </p>

          <p className="text-xs text-slate-500 sm:text-sm">
            Built for a healthier tomorrow.
          </p>
        </div>
      </div>
    </footer>
  );
}
