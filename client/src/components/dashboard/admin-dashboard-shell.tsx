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

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F2F7F5]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-[#073B3A]/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        aria-hidden={!sidebarOpen}
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(280px,88vw)] flex-col border-r border-[#DCEAE3] bg-white shadow-xl transition-transform duration-300 ease-in-out lg:w-[280px] lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#EAF0ED] px-4 sm:h-[76px] sm:px-6">
          <Link
            href="/dashboard/admin"
            onClick={closeSidebar}
            className="flex min-w-0 items-center gap-3"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#073B3A] text-[#B9F4D9] sm:h-11 sm:w-11">
              <HeartPulse size={24} />
            </div>

            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-[#073B3A] sm:text-xl">
                CuraNova
              </h1>
              <p className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.15em] text-[#78938A] sm:text-[10px] sm:tracking-[0.18em]">
                Healthcare Platform
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Admin Profile */}
        <div className="mx-3 mt-4 shrink-0 rounded-2xl border border-[#DCEAE3] bg-[#F6FAF8] p-3 sm:mx-4 sm:mt-6 sm:p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9F2E8] text-[#08796D] sm:h-11 sm:w-11">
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
        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4 sm:py-7">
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
                  onClick={closeSidebar}
                  aria-current="page"
                  className="flex items-center justify-between rounded-xl bg-[#E8F7F0] px-3 py-3 text-sm font-semibold text-[#08796D] transition hover:bg-[#DDF2E8] sm:px-3.5"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon size={19} className="shrink-0" />
                    <span>{item.label}</span>
                  </span>

                  <ChevronRight size={16} className="shrink-0" />
                </Link>
              ) : (
                <div
                  key={item.label}
                  title="This section will be available soon"
                  className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-[#91A39B] sm:px-3.5"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon size={19} className="shrink-0" />
                    <span>{item.label}</span>
                  </span>

                  <span className="shrink-0 rounded-md bg-[#F1F5F2] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide">
                    Soon
                  </span>
                </div>
              );
            })}
          </div>

          {/* Preferences */}
          <div className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9AACA4] sm:mt-9">
            Preferences
          </div>

          <div className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-[#91A39B]">
            <Settings size={19} className="shrink-0" />
            <span>Settings</span>

            <span className="ml-auto text-[9px] font-semibold uppercase">
              Soon
            </span>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-[#EAF0ED] p-3 sm:p-5">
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
      <div className="min-h-dvh min-w-0 w-full lg:pl-[280px]">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-[68px] w-full items-center justify-between gap-2 border-b border-[#DCEAE3] bg-white/95 px-3 backdrop-blur-md sm:h-[76px] sm:px-6 lg:px-8">
          {/* Header Left */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-controls="admin-sidebar"
              aria-expanded={sidebarOpen}
              className="shrink-0 rounded-xl border border-[#DCEAE3] p-2 text-[#073B3A] transition hover:bg-[#F2F7F5] lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <p className="hidden text-xs text-[#82958D] sm:block">
                CuraNova / Administration
              </p>

              <h2 className="truncate text-sm font-bold text-[#073B3A] sm:mt-1 sm:text-lg">
                Admin Dashboard
              </h2>
            </div>
          </div>

          {/* Header Right */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <div
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#78938A] sm:h-10 sm:w-10"
            >
              <Bell size={20} />

              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#0B9480]" />
            </div>

            <div className="mx-1 hidden h-8 w-px bg-[#E5ECE8] sm:block" />

            <div
              aria-label="Administrator profile"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#073B3A] text-xs font-bold text-white sm:h-9 sm:w-9 sm:text-sm"
            >
              A
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-h-[calc(100dvh-68px)] min-w-0 w-full px-3 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          <div className="mx-auto w-full min-w-0 max-w-[1500px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
