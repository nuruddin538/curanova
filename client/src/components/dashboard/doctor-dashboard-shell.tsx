"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  CalendarDays,
  Clock3,
  LayoutDashboard,
  Menu,
  Settings,
  Stethoscope,
  Users,
  X,
  FileText,
  LogOut,
} from "lucide-react";

const navigation = [
  {
    title: "Overview",
    href: "/dashboard/doctor",
    icon: LayoutDashboard,
  },
  {
    title: "Appointments",
    href: "/dashboard/doctor/appointments",
    icon: CalendarDays,
  },
  {
    title: "My Schedule",
    href: "/dashboard/doctor/schedule",
    icon: Clock3,
  },
  {
    title: "Patients",
    href: "/dashboard/doctor/patients",
    icon: Users,
  },
  {
    title: "Prescriptions",
    href: "/dashboard/doctor/prescriptions",
    icon: FileText,
  },
  {
    title: "Settings",
    href: "/dashboard/doctor/settings",
    icon: Settings,
  },
];

interface DoctorDashboardShellProps {
  children: React.ReactNode;
}

export default function DoctorDashboardShell({
  children,
}: DoctorDashboardShellProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard/doctor"
      ? pathname === href
      : pathname.startsWith(href);

  return (
    <div className="min-h-dvh overflow-x-clip bg-slate-50 text-slate-900">
      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(280px,88vw)] flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:translate-x-0 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-5 sm:px-6">
          <Link
            href="/dashboard/doctor"
            className="flex items-center gap-3"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Activity size={22} />
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight text-slate-900">
                CuraNova
              </p>
              <p className="text-xs font-medium text-slate-500">
                Doctor Portal
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setIsMobileMenuOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pb-3 pt-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut size={19} />
            <span>Back to Website</span>
          </Link>
        </div>
      </aside>

      <div className="min-h-dvh lg:pl-[280px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:h-20 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setIsMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-sm font-semibold text-slate-900 sm:text-base">
                Doctor Dashboard
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your clinical workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                Doctor Account
              </p>
              <p className="text-xs text-slate-500">Healthcare Professional</p>
            </div>

            <div className="flex size-10 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <Stethoscope size={20} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
