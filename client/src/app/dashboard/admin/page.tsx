import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

// Authentication and authorization check
async function AdminDashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Redirect users who are not logged in
  if (!session?.user) {
    redirect("/login");
  }

  // Get the authenticated user's role
  const role = (
    session.user as typeof session.user & {
      role?: string;
    }
  ).role;

  // Only admins can access this dashboard
  if (role !== "admin") {
    redirect(dashboardRoutes[role ?? ""] ?? "/login");
  }

  return (
    <main className="min-h-screen bg-[#F2F7F5] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <section className="rounded-2xl border border-[#DCEAE3] bg-white p-5 shadow-sm sm:p-7 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#08796D] sm:text-sm">
                CuraNova Administration
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#073B3A] sm:text-3xl lg:text-4xl">
                Admin Dashboard
              </h1>

              <p className="mt-2 text-sm leading-6 text-gray-600 sm:text-base">
                Welcome to CuraNova Admin Panel.
              </p>
            </div>

            <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#E8F7F0] px-4 py-2 text-sm font-semibold text-[#08776A]">
              <span className="h-2 w-2 rounded-full bg-[#08776A]" />
              Administrator
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

// Responsive loading fallback
function AdminDashboardLoading() {
  return (
    <main className="min-h-screen bg-[#F2F7F5] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="animate-pulse rounded-2xl border border-[#DCEAE3] bg-white p-5 shadow-sm sm:p-7 lg:p-8">
          <div className="h-3 w-48 rounded bg-gray-200" />
          <div className="mt-4 h-8 w-64 max-w-full rounded bg-gray-200" />
          <div className="mt-4 h-4 w-72 max-w-full rounded bg-gray-100" />
        </div>
      </div>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
