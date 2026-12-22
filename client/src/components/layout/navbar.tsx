"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  HeartPulse,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { signOut, useSession } from "@/lib/auth.client";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/find-specialists" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Health Assistant", href: "/ai-assistant" },
];

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

interface SessionUser {
  id: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
}

const getRoleLabel = (role: string) => {
  const labels: Record<string, string> = {
    admin: "Administrator",
    doctor: "Medical Specialist",
    operator: "Clinic Operator",
    patient: "Patient",
  };

  return labels[role] ?? "User";
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = useSession();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = session?.user as SessionUser | undefined;
  const role = user?.role ?? "patient";

  const dashboardPath = dashboardRoutes[role] ?? "/dashboard/patient";

  const isAuthenticated = Boolean(user);

  const appointmentPath =
    role === "admin"
      ? "/dashboard/admin/appointments"
      : role === "doctor"
      ? "/dashboard/doctor/appointments"
      : role === "operator"
      ? "/dashboard/operator/appointments"
      : "/dashboard/patient/appointments";

  const appointmentLabel =
    role === "doctor" || role === "operator"
      ? "Schedule Queue"
      : "My Appointments";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await signOut();

      toast.success("You have been logged out successfully.");

      closeMobileMenu();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderNavigationLinks = (mobile = false) => (
    <>
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={mobile ? closeMobileMenu : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive(item.href)
              ? "bg-emerald-50 text-emerald-700"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          } ${mobile ? "block w-full" : ""}`}
        >
          {item.label}
        </Link>
      ))}

      <Link
        href="/clinics"
        onClick={mobile ? closeMobileMenu : undefined}
        className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive("/clinics")
            ? "bg-emerald-50 text-emerald-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        } ${mobile ? "block w-full" : ""}`}
      >
        Clinics
      </Link>

      <Link
        href="/departments"
        onClick={mobile ? closeMobileMenu : undefined}
        className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive("/departments")
            ? "bg-emerald-50 text-emerald-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        } ${mobile ? "block w-full" : ""}`}
      >
        Departments
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
      <nav
        className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="CareSync home"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <HeartPulse size={23} strokeWidth={2.3} />
          </span>

          <span className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Cura<span className="text-emerald-600">Nova</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-1 xl:flex">
          {renderNavigationLinks()}
        </div>

        {/* Desktop Authentication */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          {isPending ? (
            <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : isAuthenticated && user ? (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 p-1.5 pr-3 transition-colors hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                  {user.image ? (
                    <span
                      className="size-full bg-cover bg-center"
                      style={{
                        backgroundImage: `url("${user.image}")`,
                      }}
                    />
                  ) : (
                    user.name?.charAt(0).toUpperCase() ?? "U"
                  )}
                </span>

                <span className="max-w-32 text-left">
                  <span className="block truncate text-sm font-semibold text-slate-900">
                    {user.name || "Account"}
                  </span>
                  <span className="block text-xs capitalize text-slate-500">
                    {getRoleLabel(role)}
                  </span>
                </span>

                <ChevronDown
                  size={16}
                  className="text-slate-500 transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="border-b border-slate-100 px-3 py-3">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user.email}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-700">
                    {getRoleLabel(role)}
                  </span>
                </div>

                <div className="space-y-1 py-2">
                  <Link
                    href={dashboardPath}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Activity size={17} />
                    Dashboard
                  </Link>

                  <Link
                    href={appointmentPath}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <CalendarDays size={17} />
                    {appointmentLabel}
                  </Link>

                  <Link
                    href="/profile"
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Settings size={17} />
                    Profile Settings
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LogOut size={17} />
                    {isLoggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              </div>
            </details>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((previous) => !previous)}
          className="flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <div className="mx-auto max-w-7xl space-y-1">
            {renderNavigationLinks(true)}

            <div className="my-3 border-t border-slate-100" />

            {isPending ? (
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ) : isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 font-semibold text-emerald-700">
                    {user.image ? (
                      <span
                        className="size-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url("${user.image}")`,
                        }}
                      />
                    ) : (
                      user.name?.charAt(0).toUpperCase() ?? "U"
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name || "Account"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {getRoleLabel(role)}
                    </p>
                  </div>
                </div>

                <Link
                  href={dashboardPath}
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Activity size={18} />
                  Dashboard
                </Link>

                <Link
                  href={appointmentPath}
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <CalendarDays size={18} />
                  {appointmentLabel}
                </Link>

                <Link
                  href="/profile"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Settings size={18} />
                  Profile Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <LogOut size={18} />
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/login"
                  onClick={closeMobileMenu}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Login
                </Link>

                <Link
                  href="/register"
                  onClick={closeMobileMenu}
                  className="rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
