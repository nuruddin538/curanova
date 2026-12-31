"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  ShieldCheck,
  Stethoscope,
  Sparkles,
  HeartPulse,
  Activity,
} from "lucide-react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

import HomeSections from "@/components/home/home-sections";

const easeOut = [0.22, 1, 0.36, 1] as const;

export default function HomePage() {
  const reduceMotion = useReducedMotion();
  const reveal = (delay = 0) =>
    reduceMotion
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.85, delay, ease: easeOut },
        };

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen overflow-hidden bg-white">
        <section className="relative isolate overflow-hidden bg-[#f3faf7]">
          {/* Ambient light and fine decorative details */}
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <motion.div
              aria-hidden="true"
              className="absolute -right-44 -top-48 h-[650px] w-[650px] rounded-full bg-emerald-200/45 blur-[100px]"
              animate={
                reduceMotion
                  ? undefined
                  : { x: [0, -28, 0], y: [0, 24, 0], scale: [1, 1.08, 1] }
              }
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              aria-hidden="true"
              className="absolute -bottom-64 -left-44 h-[620px] w-[620px] rounded-full bg-teal-100/80 blur-[110px]"
              animate={
                reduceMotion
                  ? undefined
                  : { x: [0, 30, 0], y: [0, -18, 0], scale: [1, 1.1, 1] }
              }
              transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="absolute inset-0 opacity-[0.22] [background-image:radial-gradient(#0b806c_0.7px,transparent_0.7px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]" />
          </div>

          <div className="mx-auto grid min-h-[690px] max-w-7xl items-center gap-16 px-5 py-20 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:px-12 lg:py-24">
            {/* Left: headline and search */}
            <div className="relative z-10">
              <motion.div
                {...reveal(0.08)}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/85 px-4 py-2 text-xs font-semibold text-emerald-900 shadow-[0_8px_30px_-18px_rgba(4,120,87,0.45)] backdrop-blur"
              >
                <span className="relative flex h-2 w-2">
                  <motion.span
                    className="absolute inline-flex h-full w-full rounded-full bg-emerald-500"
                    animate={
                      reduceMotion
                        ? undefined
                        : { scale: [1, 1.8, 1], opacity: [0.8, 0, 0.8] }
                    }
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                </span>
                <ShieldCheck size={15} />
                Your trusted healthcare companion
              </motion.div>

              <motion.h1
                {...reveal(0.18)}
                className="mt-7 max-w-2xl font-serif text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-[4.35rem]"
              >
                Better care starts with{" "}
                <span className="relative inline-block text-emerald-700">
                  the right connection.
                  <motion.span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-0 h-[5px] rounded-full bg-emerald-300/70"
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{
                      duration: reduceMotion ? 0 : 1.1,
                      delay: 0.9,
                      ease: easeOut,
                    }}
                  />
                </span>
              </motion.h1>

              <motion.p
                {...reveal(0.3)}
                className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg"
              >
                Discover verified specialists, book appointments with
                confidence, and manage your healthcare journey in one connected
                place.
              </motion.p>

              <motion.form
                {...reveal(0.42)}
                action="/doctors"
                method="GET"
                className="group relative mt-9 rounded-[1.4rem] border border-white/90 bg-white/90 p-3 shadow-[0_24px_70px_-34px_rgba(6,78,59,0.32)] ring-1 ring-emerald-900/[0.04] backdrop-blur-xl transition-shadow duration-500 hover:shadow-[0_30px_80px_-34px_rgba(6,78,59,0.4)] sm:p-4"
              >
                <div className="pointer-events-none absolute -inset-px -z-10 rounded-[1.4rem] bg-gradient-to-r from-emerald-200/60 via-white to-teal-200/60 opacity-0 blur transition-opacity duration-500 group-hover:opacity-100" />
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <label className="flex min-w-0 items-center gap-3 rounded-xl border border-transparent bg-[#f5f9f7] px-4 py-3 transition-colors focus-within:border-emerald-300 focus-within:bg-white">
                    <Stethoscope
                      size={19}
                      className="shrink-0 text-emerald-700"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        Specialty
                      </span>
                      <input
                        type="text"
                        name="specialty"
                        placeholder="e.g. Cardiology"
                        aria-label="Search by medical specialty"
                        className="mt-1 w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                      />
                    </span>
                  </label>

                  <label className="flex min-w-0 items-center gap-3 rounded-xl border border-transparent bg-[#f5f9f7] px-4 py-3 transition-colors focus-within:border-emerald-300 focus-within:bg-white">
                    <Search size={19} className="shrink-0 text-emerald-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                        City or location
                      </span>
                      <input
                        type="text"
                        name="city"
                        placeholder="e.g. Chattogram"
                        aria-label="Search by city or location"
                        className="mt-1 w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                      />
                    </span>
                  </label>

                  <motion.button
                    type="submit"
                    whileHover={
                      reduceMotion ? undefined : { y: -2, scale: 1.025 }
                    }
                    whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-emerald-900/15 transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    Find a doctor <ArrowRight size={17} />
                  </motion.button>
                </div>
              </motion.form>

              <motion.div
                {...reveal(0.54)}
                className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-600"
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-700" />
                  Verified specialists
                </span>
                <span className="inline-flex items-center gap-2">
                  <Stethoscope size={15} className="text-emerald-700" />
                  Multiple specialties
                </span>
              </motion.div>
            </div>

            {/* Right: layered healthcare visual */}
            <motion.div
              initial={
                reduceMotion ? false : { opacity: 0, y: 34, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.05, delay: 0.25, ease: easeOut }}
              className="relative mx-auto w-full max-w-[540px]"
            >
              <motion.div
                aria-hidden="true"
                className="absolute inset-7 rounded-[42%] bg-emerald-300/45 blur-3xl"
                animate={
                  reduceMotion
                    ? undefined
                    : { scale: [1, 1.12, 1], opacity: [0.5, 0.8, 0.5] }
                }
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              <div className="curanova-hero-visual-panel relative overflow-hidden rounded-[2.2rem] border border-white/90 bg-gradient-to-br from-emerald-100 via-[#effbf7] to-white p-7 shadow-[0_35px_90px_-38px_rgba(6,78,59,0.3)] sm:p-10">
                <motion.div
                  aria-hidden="true"
                  className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/70"
                  animate={reduceMotion ? undefined : { rotate: 360 }}
                  transition={{
                    duration: 48,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  <span className="absolute left-10 top-8 h-4 w-4 rounded-full bg-emerald-300 shadow-[0_0_24px_8px_rgba(52,211,153,0.35)]" />
                </motion.div>
                <motion.div
                  aria-hidden="true"
                  className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full border-[28px] border-emerald-200/25"
                  animate={reduceMotion ? undefined : { rotate: -360 }}
                  transition={{
                    duration: 60,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />
                <div className="relative flex min-h-[390px] flex-col items-center justify-center text-center">
                  <motion.div
                    className="relative flex h-36 w-36 items-center justify-center rounded-full border border-white bg-white/90 text-emerald-700 shadow-[0_18px_50px_-18px_rgba(4,120,87,0.28)]"
                    animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
                    transition={{
                      duration: 5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    <motion.div
                      aria-hidden="true"
                      className="absolute inset-[-12px] rounded-full border border-emerald-300/50"
                      animate={
                        reduceMotion
                          ? undefined
                          : { scale: [1, 1.16, 1], opacity: [0.7, 0.15, 0.7] }
                      }
                      transition={{
                        duration: 3.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    />
                    <Stethoscope size={76} strokeWidth={1.15} />
                    <span className="absolute -right-1 top-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white bg-emerald-600 text-white shadow-lg">
                      <HeartPulse size={18} />
                    </span>
                  </motion.div>

                  <p className="mt-8 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-800">
                    <Sparkles size={13} />
                    Healthcare, connected
                  </p>
                  <h2 className="mt-3 max-w-xs font-serif text-3xl font-semibold leading-tight text-slate-900">
                    Care that moves with you.
                  </h2>
                  <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">
                    Find specialists and make informed healthcare decisions with
                    CuraNova.
                  </p>
                  <Link
                    href="/doctors"
                    className="mt-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-5 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-700 hover:bg-emerald-700 hover:text-white hover:shadow-lg"
                  >
                    Explore specialists <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, x: -18, y: 12 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.8, delay: 0.85, ease: easeOut }}
                className="absolute -left-3 top-12 hidden items-center gap-3 rounded-2xl border border-white/90 bg-white/95 p-4 shadow-[0_18px_45px_-22px_rgba(15,23,42,0.28)] backdrop-blur sm:flex"
              >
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
              </motion.div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, x: 18, y: -10 }}
                animate={
                  reduceMotion
                    ? { opacity: 1, x: 0, y: 0 }
                    : { opacity: 1, x: 0, y: [0, -7, 0] }
                }
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        duration: 5,
                        delay: 1.05,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="absolute -right-3 bottom-12 hidden items-center gap-3 rounded-2xl border border-white/90 bg-white/95 p-4 shadow-[0_18px_45px_-22px_rgba(15,23,42,0.28)] backdrop-blur sm:flex"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Activity size={21} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    Connected health
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    One healthcare journey
                  </span>
                </span>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <HomeSections />
      </main>
    </MotionConfig>
  );
}
