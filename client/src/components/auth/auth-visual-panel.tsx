"use client";

import { motion } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";

type AuthVisualPanelProps = {
  mode: "login" | "register";
};

export default function AuthVisualPanel({ mode }: AuthVisualPanelProps) {
  const isLogin = mode === "login";

  return (
    <section className="relative hidden min-h-[720px] overflow-hidden rounded-[28px] bg-[#073B3A] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
      {/* Background decorations */}
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
      <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
      <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-[#0C7770]/30 blur-3xl" />

      <div className="absolute right-12 top-32 h-3 w-3 rounded-full bg-[#8EF0CF]" />
      <div className="absolute bottom-36 right-24 h-2 w-2 rounded-full bg-[#8EF0CF]" />

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B9F4D9] text-[#073B3A] shadow-lg shadow-black/10">
          <HeartPulse size={27} strokeWidth={2.3} />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">CuraNova</h1>
          <p className="text-xs tracking-[0.2em] text-[#B9DCD1]">
            CARE BEYOND EXPECTATIONS
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 my-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-lg"
        >
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-[#C6F5E2] backdrop-blur">
            <Sparkles size={15} />
            Your health, our priority
          </div>

          <h2 className="text-4xl font-semibold leading-[1.15] tracking-tight xl:text-5xl">
            {isLogin ? (
              <>
                Welcome back to{" "}
                <span className="text-[#91E9C7]">better healthcare.</span>
              </>
            ) : (
              <>
                A healthier future starts{" "}
                <span className="text-[#91E9C7]">with you.</span>
              </>
            )}
          </h2>

          <p className="mt-6 max-w-md text-base leading-8 text-[#C2DAD3]">
            {isLogin
              ? "Your trusted healthcare companion is here. Connect with verified specialists and manage your care in one place."
              : "Join a smarter healthcare experience. Discover specialists, book consultations and take control of your wellbeing."}
          </p>
        </motion.div>

        {/* Illustration card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="relative mt-12 max-w-md"
        >
          <div className="absolute -inset-4 rounded-[32px] bg-[#8EF0CF]/10 blur-2xl" />

          <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.08] p-6 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#B9DCD1]">CuraNova Health</p>
                <h3 className="mt-1 text-xl font-semibold">
                  Care that connects.
                </h3>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B9F4D9] text-[#073B3A]">
                <Activity size={25} />
              </div>
            </div>

            <div className="my-7 flex items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-[#9AE8CC]/25">
                <div className="absolute inset-4 rounded-full border border-[#9AE8CC]/30" />
                <div className="absolute inset-8 rounded-full bg-[#8EF0CF]/10" />

                <div className="relative flex h-24 w-24 items-center justify-center rounded-[30px] bg-[#B9F4D9] text-[#073B3A] shadow-xl shadow-black/20">
                  <HeartPulse size={52} strokeWidth={1.7} />
                </div>

                <div className="absolute -right-1 top-7 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-[#0D625B]">
                  <Stethoscope size={22} className="text-[#B9F4D9]" />
                </div>

                <div className="absolute -bottom-1 left-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-[#0D625B]">
                  <ShieldCheck size={22} className="text-[#B9F4D9]" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-5">
              <div>
                <p className="text-xs text-[#B9DCD1]">Your journey</p>
                <p className="mt-1 font-medium">Healthier starts here</p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B9F4D9] text-[#073B3A]">
                <ArrowUpRight size={20} />
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-6 text-xs text-[#B9DCD1]">
        <span>© 2026 CuraNova Healthcare</span>
        <span>Care. Connect. Thrive.</span>
      </div>
    </section>
  );
}
