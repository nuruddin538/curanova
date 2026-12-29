import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  HeartHandshake,
  HeartPulse,
  Microscope,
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
      "Every decision begins with the needs, comfort, dignity, and well-being of the patient.",
  },
  {
    icon: ShieldCheck,
    title: "Trust & Safety",
    description:
      "We prioritize verified medical professionals, responsible healthcare practices, and patient privacy.",
  },
  {
    icon: Award,
    title: "Quality Care",
    description:
      "We aim to make reliable medical guidance and professional consultations easier to access.",
  },
  {
    icon: Users,
    title: "Accessible Healthcare",
    description:
      "We work toward a healthcare experience that is easier to navigate for people from different communities.",
  },
];

const missionPoints = [
  "Make discovering qualified healthcare professionals easier.",
  "Simplify appointment scheduling and consultation access.",
  "Support secure and transparent healthcare interactions.",
  "Help patients manage their healthcare journey in one place.",
];

const advisoryRoles = [
  {
    icon: Stethoscope,
    title: "Medical Professionals",
    description:
      "Qualified healthcare professionals contribute clinical knowledge and professional perspectives.",
  },
  {
    icon: Microscope,
    title: "Clinical Quality",
    description:
      "A focus on responsible clinical standards, professional verification, and quality-oriented processes.",
  },
  {
    icon: BookOpenCheck,
    title: "Healthcare Guidance",
    description:
      "Clear health information and responsible guidance help patients make informed decisions.",
  },
];

const standards = [
  {
    title: "Professional Verification",
    description:
      "Medical professional applications are subject to an administrative verification and approval process.",
  },
  {
    title: "Patient Privacy",
    description:
      "Personal information should be handled responsibly and protected through appropriate security practices.",
  },
  {
    title: "Transparent Appointments",
    description:
      "Patients should be able to understand appointment details, consultation modes, and applicable fees.",
  },
  {
    title: "Responsible Healthcare",
    description:
      "Digital healthcare tools support access and communication but do not replace emergency services or professional medical judgment.",
  },
  {
    title: "Continuous Improvement",
    description:
      "We aim to improve the platform through feedback, responsible technology, and better service experiences.",
  },
  {
    title: "Accountability",
    description:
      "Verification, access control, and clear platform processes are important parts of building trust.",
  },
];

export default function AboutPage() {
  return (
    <main className="overflow-hidden bg-[#f8faf9] text-slate-800">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#073b35]">
        <div className="absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 -z-10 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:py-32">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              <HeartPulse size={15} />
              About CuraNova
            </span>

            <h1 className="mt-7 max-w-2xl font-serif text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
              A Better Way to
              <span className="block text-emerald-300">
                Navigate Healthcare.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-emerald-50/80 sm:text-lg">
              CuraNova is designed to make healthcare more accessible,
              organized, and easier to navigate. We bring patients and
              healthcare professionals closer through a connected digital
              healthcare experience.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/doctors"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-300"
              >
                Explore Doctors
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center rounded-xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-[2.5rem] bg-emerald-300/20 blur-2xl" />

            <div className="relative rounded-[2rem] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md sm:p-8">
              <div className="flex items-center justify-between border-b border-white/15 pb-6">
                <div>
                  <p className="text-sm font-medium text-emerald-100">
                    Our Commitment
                  </p>
                  <h2 className="mt-2 font-serif text-2xl text-white">
                    Healthcare with Purpose
                  </h2>
                </div>

                <div className="rounded-2xl bg-emerald-300/15 p-3 text-emerald-200">
                  <HeartPulse size={30} />
                </div>
              </div>

              <div className="space-y-5 py-7">
                {[
                  "Patient-centered experience",
                  "Professional verification",
                  "Responsible digital healthcare",
                  "Accessible consultation services",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="rounded-full bg-emerald-300/15 p-1.5 text-emerald-200">
                      <CheckCircle2 size={17} />
                    </div>
                    <p className="text-sm text-white/90 sm:text-base">{item}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-emerald-300/10 p-5">
                <p className="text-sm leading-7 text-emerald-50/90">
                  Our goal is simple: help people take a more confident and
                  organized approach to their healthcare journey.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-6 -left-5 hidden rounded-2xl border border-emerald-100/20 bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <ShieldCheck size={23} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Trust Matters
                  </p>
                  <p className="text-xs text-slate-500">
                    Built around patient care
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Who We Are
            </span>

            <h2 className="mt-4 font-serif text-3xl leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Bringing Healthcare Closer to Everyone.
            </h2>

            <p className="mt-6 text-base leading-8 text-slate-600">
              Finding the right healthcare professional, understanding available
              services, and arranging an appointment should not feel
              complicated.
            </p>

            <p className="mt-4 text-base leading-8 text-slate-600">
              CuraNova aims to simplify these experiences through a connected
              platform where patients can discover doctors, explore medical
              specialties, schedule appointments, and manage essential
              healthcare interactions.
            </p>

            <p className="mt-4 text-base leading-8 text-slate-600">
              We believe technology can help make healthcare services easier to
              access while keeping professional medical care and patient
              well-being at the center.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl bg-emerald-800 p-6 text-white sm:p-8">
              <HeartPulse size={32} className="text-emerald-300" />
              <h3 className="mt-7 font-serif text-2xl">
                Patient
                <br />
                Focused
              </h3>
              <p className="mt-3 text-sm leading-6 text-emerald-100/80">
                Designed around the patient experience.
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <ShieldCheck size={32} className="text-emerald-700" />
              <h3 className="mt-7 font-serif text-2xl text-slate-900">
                Trust
                <br />
                Driven
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Focused on verification and responsible practices.
              </p>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <Activity size={32} className="text-emerald-700" />
              <h3 className="mt-7 font-serif text-2xl text-slate-900">
                Connected
                <br />
                Care
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Bringing healthcare interactions together.
              </p>
            </div>

            <div className="mt-10 rounded-3xl bg-[#e5f3ed] p-6 sm:p-8">
              <Target size={32} className="text-emerald-800" />
              <h3 className="mt-7 font-serif text-2xl text-slate-900">
                Meaningful
                <br />
                Impact
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Making healthcare easier to navigate.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VISION & MISSION */}
      <section className="bg-[#edf5f1] py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 sm:px-8 lg:grid-cols-2">
          <article className="rounded-3xl bg-white p-8 shadow-sm sm:p-11">
            <div className="inline-flex rounded-2xl bg-emerald-50 p-4 text-emerald-800">
              <Target size={29} />
            </div>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Our Vision
            </p>

            <h2 className="mt-3 font-serif text-3xl text-slate-900">
              A More Connected Healthcare Future.
            </h2>

            <p className="mt-5 text-base leading-8 text-slate-600">
              To contribute to a future where people can access reliable
              healthcare services more easily, connect with qualified
              professionals, and manage their healthcare journey with greater
              confidence.
            </p>
          </article>

          <article className="rounded-3xl bg-emerald-800 p-8 text-white shadow-sm sm:p-11">
            <div className="inline-flex rounded-2xl bg-white/10 p-4 text-emerald-200">
              <HeartHandshake size={29} />
            </div>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
              Our Mission
            </p>

            <h2 className="mt-3 font-serif text-3xl">
              Making Better Healthcare Experiences Possible.
            </h2>

            <div className="mt-6 space-y-4">
              {missionPoints.map((point) => (
                <div key={point} className="flex gap-3">
                  <CheckCircle2
                    size={19}
                    className="mt-1 shrink-0 text-emerald-300"
                  />
                  <p className="text-sm leading-7 text-emerald-50/90">
                    {point}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* VALUES */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
            What Guides Us
          </span>

          <h2 className="mt-4 font-serif text-3xl text-slate-900 sm:text-4xl">
            Our Core Values
          </h2>

          <p className="mt-4 text-base leading-7 text-slate-600">
            The principles that shape our platform and the experience we aim to
            provide.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value) => {
            const Icon = value.icon;

            return (
              <article
                key={value.title}
                className="group rounded-3xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
              >
                <div className="inline-flex rounded-2xl bg-emerald-50 p-4 text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white">
                  <Icon size={26} />
                </div>

                <h3 className="mt-6 text-lg font-bold text-slate-900">
                  {value.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {value.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ADVISORY TEAM */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-end gap-6 md:grid-cols-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
                Healthcare Advisory
              </span>

              <h2 className="mt-4 font-serif text-3xl text-slate-900 sm:text-4xl">
                Guided by Healthcare Expertise.
              </h2>
            </div>

            <p className="text-sm leading-7 text-slate-600 md:text-base">
              CuraNova emphasizes professional medical knowledge, clinical
              quality, and responsible healthcare information. These are the
              areas of expertise that guide our platform.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {advisoryRoles.map((role) => {
              const Icon = role.icon;

              return (
                <article
                  key={role.title}
                  className="rounded-3xl border border-slate-200 bg-[#f8faf9] p-7 sm:p-8"
                >
                  <div className="inline-flex rounded-2xl bg-white p-4 text-emerald-700 shadow-sm">
                    <Icon size={28} />
                  </div>

                  <h3 className="mt-6 text-xl font-semibold text-slate-900">
                    {role.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {role.description}
                  </p>
                </article>
              );
            })}
          </div>

          <p className="mt-7 text-xs leading-6 text-slate-500">
            Advisory roles describe the areas of expertise that inform our
            platform. Individual advisors and formal appointments will be
            published when officially confirmed.
          </p>
        </div>
      </section>

      {/* PARTNER CENTERS */}
      <section
        id="partner-centers"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 lg:py-24"
      >
        <div className="rounded-[2rem] border border-emerald-100 bg-[#edf5f1] p-8 sm:p-12">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto inline-flex rounded-2xl bg-white p-4 text-emerald-800 shadow-sm">
              <Building2 size={30} />
            </div>

            <span className="mt-6 block text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Healthcare Network
            </span>

            <h2 className="mt-3 font-serif text-3xl text-slate-900 sm:text-4xl">
              Partner Medical Centers
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">
              We aim to connect patients with healthcare providers and medical
              centers through a trusted digital network. Approved partner
              centers will appear here as the network grows.
            </p>

            <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800">
              <BadgeCheck size={18} />
              Approved partners only
            </div>

            <div className="mt-8">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
              >
                Partner With CuraNova
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CLINICAL STANDARDS */}
      <section className="bg-[#073b35] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-emerald-300" />

            <span className="mt-5 block text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
              Our Commitment
            </span>

            <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
              Core Clinical Standards
            </h2>

            <p className="mt-4 text-sm leading-7 text-emerald-50/75 sm:text-base">
              Responsible digital healthcare begins with trust, professional
              accountability, and patient-centered practices.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {standards.map((standard, index) => (
              <article
                key={standard.title}
                className="rounded-2xl border border-white/10 bg-white/[0.06] p-7 transition hover:bg-white/10"
              >
                <span className="text-sm font-bold text-emerald-300">
                  0{index + 1}
                </span>

                <h3 className="mt-5 text-lg font-semibold text-white">
                  {standard.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-emerald-50/75">
                  {standard.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-white px-7 py-12 text-center shadow-sm ring-1 ring-slate-200 sm:px-14 sm:py-16">
          <div className="mx-auto inline-flex rounded-2xl bg-emerald-50 p-4 text-emerald-800">
            <HeartPulse size={30} />
          </div>

          <h2 className="mt-6 font-serif text-3xl text-slate-900 sm:text-4xl">
            Your Healthcare Journey Starts Here.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            Explore healthcare professionals, discover specialties, and take the
            next step toward a more organized healthcare experience with
            CuraNova.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/doctors"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
            >
              Find a Doctor
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/contact"
              className="rounded-xl border border-slate-300 px-7 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Get in Touch
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
