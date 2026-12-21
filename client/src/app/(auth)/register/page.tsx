"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { authClient, signUp } from "@/lib/auth.client";
import AuthVisualPanel from "@/components/auth/auth-visual-panel";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please complete all required fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      setError(
        "Password must contain at least one uppercase and one lowercase letter."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        callbackURL: "/dashboard/patient",
      });

      if (result.error) {
        setError(result.error.message || "Could not create your account.");
        return;
      }

      router.push("/dashboard/patient");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError("");

    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard/patient",
      });
    } catch {
      setError("Google registration could not be started.");
    }
  };

  return (
    <main className="min-h-screen bg-[#F2F7F5] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[30px] bg-white shadow-[0_25px_100px_rgba(7,59,58,0.09)] lg:grid-cols-[1.05fr_0.95fr]">
        <AuthVisualPanel mode="register" />

        <section className="flex items-center justify-center px-5 py-10 sm:px-12 lg:px-10 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#073B3A] text-[#B9F4D9]">
                <HeartPulse size={25} />
              </div>
              <span className="text-2xl font-bold tracking-tight text-[#073B3A]">
                CuraNova
              </span>
            </div>

            <div className="mb-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E8F7F0] px-3 py-2 text-xs font-semibold text-[#08776A]">
                <ShieldCheck size={15} />
                JOIN OUR HEALTHCARE COMMUNITY
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#123D37] sm:text-4xl">
                Create your account<span className="text-[#0B9480]">.</span>
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#71827D]">
                Get started with a smarter, more connected healthcare
                experience.
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Full name
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <UserRound size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Email address
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <Mail size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Create password
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <LockKeyhole size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="text-[#78938A] transition hover:text-[#08776A]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="mt-2 text-xs text-[#91A29A]">
                  Use at least 6 characters, including uppercase and lowercase
                  letters.
                </p>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Confirm password
                </label>

                <div className="flex h-13 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <LockKeyhole size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="text-[#78938A] transition hover:text-[#08776A]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#08796D] font-semibold text-white shadow-lg shadow-[#08796D]/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#06675D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating your account..." : "Create my account"}
                {!loading && (
                  <ArrowRight
                    size={19}
                    className="transition group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#E5ECE8]" />
              <span className="text-xs font-medium text-[#9AA9A3]">OR</span>
              <div className="h-px flex-1 bg-[#E5ECE8]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleRegister}
              className="flex h-13 w-full items-center justify-center gap-3 rounded-2xl border border-[#DCE8E3] bg-white text-sm font-semibold text-[#294A43] transition hover:border-[#9FC8B9] hover:bg-[#F8FCFA]"
            >
              <span className="text-lg font-bold text-[#4285F4]">G</span>
              Sign up with Google
            </button>

            <p className="mt-7 text-center text-sm text-[#7A8D85]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#08796D] transition hover:text-[#064E48]"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-5 text-center text-xs leading-6 text-[#A0AEA8]">
              By creating an account, you agree to use CuraNova responsibly.
              <br />
              Your health information deserves privacy and care.
            </p>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
