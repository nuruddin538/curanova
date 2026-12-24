"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { authClient, signIn } from "@/lib/auth.client";
import AuthVisualPanel from "@/components/auth/auth-visual-panel";

interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  role?: string;
}

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

function getDashboardRoute(role?: string) {
  return dashboardRoutes[role ?? "patient"] ?? "/dashboard/patient";
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });

      if (result.error) {
        const message = result.error.message || "Invalid email or password.";

        setError(message);
        toast.error(message);
        return;
      }

      const user = result.data?.user as AuthUser | undefined;

      // Read the role from the authenticated Better Auth session.
      let role = user?.role;

      if (!role) {
        const sessionResult = await authClient.getSession();
        role = (sessionResult.data?.user as AuthUser | undefined)?.role;
      }

      toast.success("Welcome back to CuraNova.");

      router.replace(getDashboardRoute(role));
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");

    try {
      setGoogleLoading(true);

      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard/patient",
      });
    } catch {
      const message = "Google sign-in could not be started.";
      setError(message);
      toast.error(message);
      setGoogleLoading(false);
    }
  };

  const isSubmitting = loading || googleLoading;

  return (
    <main className="min-h-screen bg-[#F2F7F5] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1500px] overflow-hidden rounded-[30px] bg-white shadow-[0_25px_100px_rgba(7,59,58,0.09)] lg:grid-cols-[1.05fr_0.95fr]">
        <AuthVisualPanel mode="login" />

        <section className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-10 xl:px-20">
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

            <div className="mb-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E8F7F0] px-3 py-2 text-xs font-semibold text-[#08776A]">
                <ShieldCheck size={15} />
                SECURE HEALTHCARE ACCESS
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#123D37] sm:text-4xl">
                Welcome back
                <span className="text-[#0B9480]">.</span>
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#71827D]">
                Sign in to manage your healthcare journey with CuraNova.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Email address
                </label>

                <div className="flex h-14 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <Mail size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#294A43]"
                >
                  Password
                </label>

                <div className="flex h-14 items-center gap-3 rounded-2xl border border-[#DCE8E3] bg-[#FAFCFB] px-4 transition focus-within:border-[#159C83] focus-within:ring-4 focus-within:ring-[#159C83]/10">
                  <LockKeyhole size={19} className="shrink-0 text-[#78938A]" />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-full w-full bg-transparent py-3 text-sm text-[#183D36] outline-none placeholder:text-[#A0B1AA]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="text-[#78938A] transition hover:text-[#08776A]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#71827D]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    disabled={isSubmitting}
                    className="size-4 rounded border-[#C8DAD2] accent-[#08796D]"
                  />
                  Remember me
                </label>

                <span className="text-xs text-[#91A29A]">Secure sign-in</span>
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
                disabled={isSubmitting}
                className="group flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#08796D] font-semibold text-white shadow-lg shadow-[#08796D]/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#06675D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to your account
                    <ArrowRight
                      size={19}
                      className="transition group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#E5ECE8]" />
              <span className="text-xs font-medium text-[#9AA9A3]">
                OR CONTINUE WITH
              </span>
              <div className="h-px flex-1 bg-[#E5ECE8]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-[#DCE8E3] bg-white text-sm font-semibold text-[#294A43] transition hover:border-[#9FC8B9] hover:bg-[#F8FCFA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {googleLoading ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <span className="text-lg font-bold text-[#4285F4]">G</span>
              )}
              Continue with Google
            </button>

            <p className="mt-8 text-center text-sm text-[#7A8D85]">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-bold text-[#08796D] transition hover:text-[#064E48]"
              >
                Create account
              </Link>
            </p>

            <p className="mt-6 text-center text-xs leading-6 text-[#A0AEA8]">
              Your account and personal information are protected.
              <br />
              CuraNova — Your Health, Our Priority.
            </p>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
