import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  HeartHandshake,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Target,
  Users,
} from "lucide-react";

const values = [
  {
    icon: HeartHandshake,
    title: "Patient First",
    description:
      "Every decision starts with the needs, comfort, and well-being of our patients.",
  },
  {
    icon: ShieldCheck,
    title: "Trust & Transparency",
    description:
      "We prioritize verified medical professionals, transparent information, and secure healthcare experiences.",
  },
  {
    icon: Award,
    title: "Clinical Excellence",
    description:
      "We encourage professional standards and quality-focused healthcare services.",
  },
  {
    icon: HeartPulse,
    title: "Accessible Healthcare",
    description:
      "We make discovering healthcare professionals and accessing consultations easier.",
  },
];

const standards = [
  "Medical professional verification before doctor onboarding.",
  "Secure handling of patient information.",
  "Transparent consultation fees and appointment details.",
  "Structured appointment and consultation management.",
  "Responsible use of technology in healthcare.",
  "Clear communication between patients and healthcare professionals.",
];

const steps = [
  {
    number: "01",
    title: "Discover",
    description:
      "Explore healthcare professionals and available medical specialties.",
  },
  {
    number: "02",
    title: "Connect",
    description: "Choose a suitable consultation option and appointment time.",
  },
  {
    number: "03",
    title: "Consult",
    description:
      "Connect with healthcare professionals through your selected consultation method.",
  },
  {
    number: "04",
    title: "Continue",
    description:
      "Manage your appointments and continue your healthcare journey.",
  },
];

export default function AboutPage() {
  return (
    <main className="overflow-hidden bg-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#073f39]">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 sm:px-8 sm:py-28 lg:grid-cols-2 lg:px-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-emerald-100">
              <HeartPulse size={16} />
              About CuraNova
            </span>

            <h1 className="mt-7 max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              A Better Way to
              <span className="mt-2 block font-serif italic text-emerald-300">
                Experience Healthcare.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-emerald-50/80 sm:text-lg">
              CuraNova is designed to make healthcare discovery and consultation
              more accessible, organized, and convenient. We connect patients
              with healthcare professionals through a technology-driven
              healthcare platform.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/doctors"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 font-semibold text-[#073f39] transition hover:bg-emerald-300"
              >
                Find a Doctor
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/contact"
                className="rounded-xl border border-white/25 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-[2rem] bg-emerald-300/20 blur-2xl" />

            <div className="relative rounded-[2rem] border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-xl sm:p-9">
              <div className="flex aspect-[4/3] items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-100 to-teal-200">
                <div className="text-center">
                  <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-white shadow-xl">
                    <Activity
                      size={58}
                      strokeWidth={1.5}
                      className="text-emerald-700"
                    />
                  </div>
                  <p className="mt-6 text-2xl font-semibold text-[#073f39]">
                    CuraNova
                  </p>
                  <p className="mt-2 text-sm text-emerald-900/70">
                    Healthcare, Connected.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/10 p-4">
                  <ShieldCheck className="text-emerald-300" size={25} />
                  <p className="mt-3 font-semibold text-white">
                    Verified Professionals
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-4">
                  <HeartPulse className="text-emerald-300" size={25} />
                  <p className="mt-3 font-semibold text-white">
                    Patient Focused
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision and Mission */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Our Purpose
          </span>

          <h2 className="mt-4 font-serif text-3xl leading-tight text-slate-900 sm:text-5xl">
            Building a More Connected Healthcare Experience
          </h2>

          <p className="mt-6 leading-8 text-slate-600">
            We believe that finding the right healthcare professional should be
            simple, transparent, and convenient.
          </p>
        </div>

        <div className="mt-14 grid gap-7 md:grid-cols-2">
          <article className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-8 sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-white">
              <Target size={28} />
            </div>

            <h3 className="mt-7 text-2xl font-semibold text-slate-900">
              Our Vision
            </h3>

            <p className="mt-4 leading-8 text-slate-600">
              To contribute to a future where people can discover trusted
              healthcare professionals and access organized healthcare services
              through a reliable digital platform.
            </p>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#073f39] text-white">
              <HeartHandshake size={28} />
            </div>

            <h3 className="mt-7 text-2xl font-semibold text-slate-900">
              Our Mission
            </h3>

            <p className="mt-4 leading-8 text-slate-600">
              To simplify healthcare discovery, appointment management, and
              consultation experiences by connecting patients and verified
              healthcare professionals through technology.
            </p>
          </article>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-[#f5faf8] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
              What Guides Us
            </span>

            <h2 className="mt-4 font-serif text-3xl text-slate-900 sm:text-5xl">
              The Values Behind CuraNova
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Our platform is built around principles that support responsible,
              accessible, and patient-focused healthcare.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.title}
                  className="group rounded-3xl border border-slate-200/80 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                    <Icon size={27} />
                  </div>

                  <h3 className="mt-6 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clinical Standards */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-10 lg:py-28">
        <div>
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Our Commitment
          </span>

          <h2 className="mt-4 font-serif text-3xl leading-tight text-slate-900 sm:text-5xl">
            Responsible Healthcare Starts with Trust
          </h2>

          <p className="mt-6 leading-8 text-slate-600">
            CuraNova aims to support a reliable healthcare experience through
            verification, privacy-conscious technology, and transparent platform
            practices.
          </p>

          <Link
            href="/doctors"
            className="mt-8 inline-flex items-center gap-2 font-semibold text-emerald-700 transition hover:gap-3"
          >
            Explore Our Specialists
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-7 sm:p-10">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-white">
              <Stethoscope size={27} />
            </div>

            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Clinical Standards
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Principles guiding our platform
              </p>
            </div>
          </div>

          <ul className="mt-8 space-y-5">
            {standards.map((standard) => (
              <li key={standard} className="flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="mt-1 shrink-0 text-emerald-700"
                />
                <span className="text-sm leading-7 text-slate-700">
                  {standard}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Healthcare Ecosystem */}
      <section className="bg-[#073f39] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Our Healthcare Ecosystem
            </span>

            <h2 className="mt-4 font-serif text-3xl text-white sm:text-5xl">
              Connecting People and Healthcare Professionals
            </h2>

            <p className="mt-5 leading-8 text-emerald-50/75">
              CuraNova is designed to support patients, doctors, and healthcare
              service providers through one connected digital experience.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Users,
                title: "For Patients",
                description:
                  "Discover specialists, explore departments, and manage consultation appointments.",
              },
              {
                icon: Stethoscope,
                title: "For Doctors",
                description:
                  "Build a professional profile and manage availability and patient consultations.",
              },
              {
                icon: HeartHandshake,
                title: "For Healthcare Centers",
                description:
                  "Support organized healthcare services and connected clinic operations.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.title}
                  className="rounded-3xl border border-white/15 bg-white/10 p-8 backdrop-blur-sm"
                >
                  <Icon size={32} className="text-emerald-300" />

                  <h3 className="mt-6 text-xl font-semibold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-emerald-50/75">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-emerald-50 px-7 py-14 text-center sm:px-12">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-200/50 blur-3xl" />

          <div className="relative">
            <h2 className="font-serif text-3xl text-slate-900 sm:text-5xl">
              Your Healthcare Journey Starts Here
            </h2>

            <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-600">
              Explore healthcare professionals and discover a more organized way
              to manage your consultations.
            </p>

            <Link
              href="/doctors"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-7 py-4 font-semibold text-white transition hover:bg-emerald-800"
            >
              Get Started
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
