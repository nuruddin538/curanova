"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  HeartPulse,
  Sparkles,
  BriefcaseBusiness,
  Heart,
  LifeBuoy,
} from "lucide-react";

const navigation = [
  {
    label: "Overview",
    href: "/dashboard/patient",
    icon: LayoutDashboard,
  },
  {
    label: "Appointments",
    href: "/dashboard/patient/appointments",
    icon: CalendarDays,
  },
  {
    label: "Saved Specialists",
    href: "/dashboard/patient/saved-specialists",
    icon: Heart,
  },
  {
    label: "AI Assistant",
    href: "/dashboard/patient/ai-assistant",
    icon: Sparkles,
  },
  {
    label: "Apply for a Role",
    href: "/dashboard/patient/applications",
    icon: BriefcaseBusiness,
  },
  {
    label: "Payments",
    href: "/dashboard/patient/payments",
    icon: CreditCard,
  },
  {
    label: "Support",
    href: "/dashboard/support",
    icon: LifeBuoy,
  },
];

export default function PatientDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-teal-800"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <HeartPulse size={20} />
            </span>
            <span className="hidden sm:inline">CuraNova</span>
          </Link>

          <nav
            aria-label="Patient dashboard navigation"
            className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {navigation.map((item) => {
              const Icon = item.icon;

              const isActive =
                item.href === "/dashboard/patient"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                    isActive
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {children}
    </>
  );
}
