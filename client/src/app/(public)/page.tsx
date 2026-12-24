import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import HomeSections from "@/components/home/home-sections";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      {/* HERO SECTION */}
      <section className="relative isolate overflow-hidden bg-[#f4faf7]">
        <div className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 -z-10 h-[500px] w-[500px] rounded-full bg-teal-100/70 blur-3xl" />

        <div className="mx-auto grid min-h-[680px] max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-24">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-sm">
              <ShieldCheck size={15} />
              Your trusted healthcare companion
            </div>

            <h1 className="mt-7 max-w-2xl font-serif text-5xl font-semibold leading-[1.12] tracking-tight text-slate-950 sm:text-6xl lg:text-[4.25rem]">
              Better care starts with{" "}
              <span className="text-emerald-700">the right connection.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Discover verified specialists, book appointments with confidence,
              and manage your healthcare journey in one connected place.
            </p>

            <form
              action="/doctors"
              method="GET"
              className="mt-9 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-emerald-950/5 sm:p-4"
            >
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <label className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <Stethoscope
                    size={19}
                    className="shrink-0 text-emerald-700"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Specialty
                    </span>
                    <input
                      type="text"
                      name="specialty"
                      placeholder="e.g. Cardiology"
                      className="mt-1 w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                    />
                  </span>
                </label>

                <label className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <Search size={19} className="shrink-0 text-emerald-700" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      City or location
                    </span>
                    <input
                      type="text"
                      name="city"
                      placeholder="e.g. Chattogram"
                      className="mt-1 w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                    />
                  </span>
                </label>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-4 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  Find a doctor
                  <ArrowRight size={17} />
                </button>
              </div>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={15} className="text-emerald-700" />
                Verified specialists
              </span>
              <span className="inline-flex items-center gap-2">
                <Stethoscope size={15} className="text-emerald-700" />
                Multiple specialties
              </span>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute inset-5 rounded-[42%] bg-emerald-200/50 blur-2xl" />

            <div className="relative overflow-hidden rounded-[2rem] border border-white bg-gradient-to-br from-emerald-100 via-teal-50 to-white p-7 shadow-2xl shadow-emerald-950/10 sm:p-10">
              <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full border-[25px] border-white/40" />
              <div className="absolute -bottom-16 -left-12 h-56 w-56 rounded-full border-[30px] border-emerald-200/30" />

              <div className="relative flex min-h-[390px] flex-col items-center justify-center text-center">
                <div className="flex h-36 w-36 items-center justify-center rounded-full border border-white bg-white/80 text-emerald-700 shadow-lg shadow-emerald-900/10">
                  <Stethoscope size={76} strokeWidth={1.2} />
                </div>

                <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-emerald-800">
                  Healthcare, connected
                </p>

                <h2 className="mt-3 max-w-xs font-serif text-3xl font-semibold text-slate-900">
                  Care that moves with you.
                </h2>

                <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">
                  Find specialists and make informed healthcare decisions with
                  CuraNova.
                </p>

                <Link
                  href="/doctors"
                  className="mt-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-700 hover:text-white"
                >
                  Explore specialists
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>

            <div className="absolute -left-3 top-12 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <ShieldCheck size={21} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  Verified care
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Trusted professionals
                </span>
              </span>
            </div>

            <div className="absolute -right-3 bottom-12 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Stethoscope size={21} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  Connected health
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  One healthcare journey
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* REMAINING HOME PAGE SECTIONS */}
      <HomeSections />
    </main>
  );
}
