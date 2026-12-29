"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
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
  ClipboardList,
  Ticket,
  FileText,
  UserRoundCog,
} from "lucide-react";

interface AdminDashboardShellProps {
  children: ReactNode;
}

const navigationGroups = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/dashboard/admin",
      },
    ],
  },
  {
    title: "People Management",
    items: [
      {
        label: "Doctor Applications",
        icon: Stethoscope,
        href: "/dashboard/admin/doctors",
      },
      {
        label: "Doctor Management",
        icon: Building2,
        href: "/dashboard/admin/doctor-management",
      },
      {
        label: "Operator Applications",
        icon: ClipboardList,
        href: "/dashboard/admin/operator-applications",
      },
      {
        label: "Operator Management",
        icon: UserRoundCog,
        href: "/dashboard/admin/operator-management",
      },
      {
        label: "Patients & Users",
        icon: Users,
        href: "/dashboard/admin/users",
      },
    ],
  },
  {
    title: "Platform Management",
    items: [
      {
        label: "Departments",
        icon: Building2,
        href: "/dashboard/admin/departments",
      },
      {
        label: "Appointments",
        icon: CalendarDays,
        href: "/dashboard/admin/appointments",
      },
      {
        label: "Payments",
        icon: CreditCard,
        href: "/dashboard/admin/payments",
      },
    ],
  },
  {
    title: "Support & Security",
    items: [
      {
        label: "Support Tickets",
        icon: Ticket,
        href: "/dashboard/admin/tickets",
      },
      {
        label: "Audit Logs",
        icon: FileText,
        href: "/dashboard/admin/audit-logs",
      },
    ],
  },
];

const preferenceItems = [
  {
    label: "Admin Settings",
    icon: Settings,
    href: "/dashboard/admin/settings",
  },
];

const pageTitles: Record<string, string> = {
  "/dashboard/admin": "Dashboard Overview",
  "/dashboard/admin/doctors": "Doctor Applications",
  "/dashboard/admin/doctor-management": "Doctor Management",
  "/dashboard/admin/operator-applications": "Operator Applications",
  "/dashboard/admin/operator-management": "Operator Management",
  "/dashboard/admin/users": "Patients & Users",
  "/dashboard/admin/departments": "Department Management",
  "/dashboard/admin/appointments": "Appointment Management",
  "/dashboard/admin/payments": "Payment Management",
  "/dashboard/admin/tickets": "Support Tickets",
  "/dashboard/admin/audit-logs": "Audit Logs",
  "/dashboard/admin/settings": "Admin Settings",
};

export default function AdminDashboardShell({
  children,
}: AdminDashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  const isActive = (href: string) => {
    if (href === "/dashboard/admin") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const currentPage =
    pageTitles[pathname] ??
    Object.entries(pageTitles).find(
      ([path]) => path !== "/dashboard/admin" && pathname.startsWith(`${path}/`)
    )?.[1] ??
    "Admin Dashboard";

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F2F7F5]">
      {/* Mobile sidebar overlay */}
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
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(280px,88vw)] flex-col border-r border-[#DCEAE3] bg-white shadow-xl transition-transform duration-300 ease-in-out lg:w-[280px] lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#EAF0ED] px-4 sm:h-[76px] sm:px-6">
          <Link
            href="/"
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
          {navigationGroups.map((group) => (
            <div key={group.title} className="mb-7 last:mb-0">
              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9AACA4]">
                {group.title}
              </p>

              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeSidebar}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition sm:px-3.5 ${
                        active
                          ? "bg-[#E8F7F0] font-semibold text-[#08796D] hover:bg-[#DDF2E8]"
                          : "font-medium text-[#526B61] hover:bg-[#F2F7F5]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon size={19} className="shrink-0" />
                        <span>{item.label}</span>
                      </span>

                      {active && (
                        <ChevronRight
                          size={16}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Preferences */}
          <div className="mt-8">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9AACA4]">
              Preferences
            </p>

            <div className="space-y-1.5">
              {preferenceItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeSidebar}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm transition sm:px-3.5 ${
                      active
                        ? "bg-[#E8F7F0] font-semibold text-[#08796D]"
                        : "font-medium text-[#526B61] hover:bg-[#F2F7F5]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={19} className="shrink-0" />
                      <span>{item.label}</span>
                    </span>

                    {active && <ChevronRight size={16} />}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-[#EAF0ED] p-3 sm:p-5">
          <div className="rounded-xl bg-[#F6FAF8] p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#08796D]" />
              <p className="text-xs font-semibold text-[#173E37]">
                CuraNova Admin Panel
              </p>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-[#82958D]">
              Secure healthcare management and platform control.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-h-dvh min-w-0 w-full lg:pl-[280px]">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[68px] w-full items-center justify-between gap-2 border-b border-[#DCEAE3] bg-white/95 px-3 backdrop-blur-md sm:h-[76px] sm:px-6 lg:px-8">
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
                {currentPage}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <div
              aria-label="Notifications"
              title="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#78938A] sm:h-10 sm:w-10"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#0B9480]" />
            </div>

            <div className="mx-1 hidden h-8 w-px bg-[#E5ECE8] sm:block" />

            <div
              aria-label="Administrator profile"
              title="Administrator"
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
