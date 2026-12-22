import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

async function AdminDashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Redirect unauthenticated users
  if (!session?.user) {
    redirect("/login");
  }

  // Get authenticated user role
  const role = (
    session.user as typeof session.user & {
      role?: string;
    }
  ).role;

  // Restrict this dashboard to administrators
  if (role !== "admin") {
    redirect(dashboardRoutes[role ?? ""] ?? "/login");
  }

  return (
    <section className="rounded-2xl border border-[#DCEAE3] bg-white p-5 shadow-sm sm:p-7 lg:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#08796D] sm:text-sm">
            CuraNova Administration
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#073B3A] sm:text-3xl lg:text-4xl">
            Welcome to Admin Dashboard
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-600 sm:text-base">
            Manage your healthcare platform from one central workspace.
          </p>
        </div>

        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#E8F7F0] px-4 py-2 text-sm font-semibold text-[#08776A]">
          <span className="h-2 w-2 rounded-full bg-[#08776A]" />
          Administrator
        </div>
      </div>
    </section>
  );
}

function DashboardLoading() {
  return (
    <div className="animate-pulse rounded-2xl border border-[#DCEAE3] bg-white p-6 sm:p-8">
      <div className="h-3 w-48 rounded bg-gray-200" />
      <div className="mt-5 h-8 w-72 max-w-full rounded bg-gray-200" />
      <div className="mt-4 h-4 w-80 max-w-full rounded bg-gray-100" />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminDashboardShell>
      <Suspense fallback={<DashboardLoading />}>
        <AdminDashboardContent />
      </Suspense>
    </AdminDashboardShell>
  );
}
