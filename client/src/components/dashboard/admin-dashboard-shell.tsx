"use client";

import { useState } from "react";
import Link from "next/link";
import {
  HeartPulse,
  LayoutDashboard,
  Users,
  Stethoscope,
  Building2,
  CalendarDays,
  CreditCard,
  Settings,
  Menu,
  X,
  ChevronRight,
  Bell,
  Search,
  ShieldCheck,
} from "lucide-react";

import type { ReactNode } from "react";

interface AdminDashboardShellProps {
  children: ReactNode;
}

const navigationItems = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    href: "/dashboard/admin",
    active: true,
  },
  {
    label: "Doctor Applications",
    icon: Stethoscope,
    href: "#",
    active: false,
  },
  {
    label: "Patients & Users",
    icon: Users,
    href: "#",
    active: false,
  },
  {
    label: "Clinics",
    icon: Building2,
    href: "#",
    active: false,
  },
  {
    label: "Appointments",
    icon: CalendarDays,
    href: "#",
    active: false,
  },
  {
    label: "Payments",
    icon: CreditCard,
    href: "#",
    active: false,
  },
];

export default function AdminDashboardShell({
  children,
}: AdminDashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F2F7F5]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#073B3A]/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[#DCEAE3] bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-[76px] items-center justify-between border-b border-[#EAF0ED] px-6">
          <Link
            href="/dashboard/admin"
            className="flex items-center gap-3"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#073B3A] text-[#B9F4D9]">
              <HeartPulse size={25} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#073B3A]">
                CuraNova
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78938A]">
                Healthcare Platform
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Admin Profile */}
        <div className="mx-4 mt-6 rounded-2xl border border-[#DCEAE3] bg-[#F6FAF8] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9F2E8] text-[#08796D]">
              <ShieldCheck size={22} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#173E37]">
                Administrator
              </p>
              <p className="mt-1 text-xs text-[#82958D]">System Management</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9AACA4]">
            Main Menu
          </p>

          <div className="space-y-1.5">
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return item.active ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-[#E8F7F0] px-3.5 py-3 text-sm font-semibold text-[#08796D]"
                >
                  <span className="flex items-center gap-3">
                    <Icon size={19} />
                    {item.label}
                  </span>

                  <ChevronRight size={16} />
                </Link>
              ) : (
                <div
                  key={item.label}
                  title="This section will be available soon"
                  className="flex cursor-not-allowed items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium text-[#91A39B]"
                >
                  <span className="flex items-center gap-3">
                    <Icon size={19} />
                    {item.label}
                  </span>

                  <span className="rounded-md bg-[#F1F5F2] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide">
                    Soon
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9AACA4]">
            Preferences
          </div>

          <div className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-[#91A39B]">
            <Settings size={19} />
            Settings
            <span className="ml-auto text-[9px] font-semibold uppercase">
              Soon
            </span>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-[#EAF0ED] p-5">
          <div className="rounded-xl bg-[#F6FAF8] p-3">
            <p className="text-xs font-semibold text-[#173E37]">
              CuraNova Admin Panel
            </p>
            <p className="mt-1 text-[11px] text-[#82958D]">
              Secure healthcare management
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-h-screen lg:pl-[280px]">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#DCEAE3] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-xl border border-[#DCEAE3] p-2.5 text-[#073B3A] transition hover:bg-[#F2F7F5] lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <p className="hidden text-xs text-[#82958D] sm:block">
                CuraNova / Administration
              </p>
              <h2 className="truncate text-base font-bold text-[#073B3A] sm:mt-1 sm:text-lg">
                Admin Dashboard
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              aria-label="Search"
              className="hidden rounded-xl p-2.5 text-[#78938A] transition hover:bg-[#F2F7F5] sm:block"
            >
              <Search size={20} />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-xl p-2.5 text-[#78938A] transition hover:bg-[#F2F7F5]"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#0B9480]" />
            </button>

            <div className="hidden h-8 w-px bg-[#E5ECE8] sm:block" />

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#073B3A] text-sm font-bold text-white">
              A
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto w-full max-w-[1500px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
