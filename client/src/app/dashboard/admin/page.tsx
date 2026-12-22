import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Stethoscope,
  Users,
  UserRoundCheck,
  Wallet,
} from "lucide-react";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";

// Dashboard route configuration
const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

// Sample statistics
const statistics = [
  {
    title: "Total Patients",
    value: "2,840",
    change: "+12.8%",
    description: "Compared to last month",
    icon: Users,
    trend: "up",
    iconBg: "bg-[#E8F7F0]",
    iconColor: "text-[#08796D]",
  },
  {
    title: "Verified Doctors",
    value: "186",
    change: "+8.2%",
    description: "Compared to last month",
    icon: Stethoscope,
    trend: "up",
    iconBg: "bg-[#EEF2FF]",
    iconColor: "text-[#5265C7]",
  },
  {
    title: "Appointments",
    value: "1,248",
    change: "+15.4%",
    description: "Compared to last month",
    icon: CalendarDays,
    trend: "up",
    iconBg: "bg-[#FFF5E8]",
    iconColor: "text-[#D58A31]",
  },
  {
    title: "Total Revenue",
    value: "৳4,85,600",
    change: "-2.4%",
    description: "Compared to last month",
    icon: Wallet,
    trend: "down",
    iconBg: "bg-[#FCEEF2]",
    iconColor: "text-[#C45C79]",
  },
];

// Sample appointments
const appointments = [
  {
    patient: "Sarah Ahmed",
    doctor: "Dr. Mahmud Hasan",
    department: "Cardiology",
    date: "22 Dec, 2026",
    time: "09:30 AM",
    status: "Confirmed",
    initials: "SA",
    avatar: "bg-[#E8F7F0] text-[#08796D]",
  },
  {
    patient: "Rahim Uddin",
    doctor: "Dr. Nusrat Jahan",
    department: "Dermatology",
    date: "22 Dec, 2026",
    time: "10:00 AM",
    status: "Pending",
    initials: "RU",
    avatar: "bg-[#EEF2FF] text-[#5265C7]",
  },
  {
    patient: "Fatima Akter",
    doctor: "Dr. Arif Rahman",
    department: "Neurology",
    date: "22 Dec, 2026",
    time: "11:30 AM",
    status: "Completed",
    initials: "FA",
    avatar: "bg-[#FFF5E8] text-[#D58A31]",
  },
  {
    patient: "Tanvir Hossain",
    doctor: "Dr. Samira Khan",
    department: "Pediatrics",
    date: "22 Dec, 2026",
    time: "01:00 PM",
    status: "Cancelled",
    initials: "TH",
    avatar: "bg-[#FCEEF2] text-[#C45C79]",
  },
];

// Sample doctor applications
const applications = [
  {
    name: "Dr. Ayesha Rahman",
    specialty: "Cardiologist",
    submitted: "Today",
    initials: "AR",
  },
  {
    name: "Dr. Tanvir Ahmed",
    specialty: "Neurologist",
    submitted: "Yesterday",
    initials: "TA",
  },
  {
    name: "Dr. Nusrat Jahan",
    specialty: "Dermatologist",
    submitted: "2 days ago",
    initials: "NJ",
  },
];

// Statistics Card
function StatCard({ item }: { item: (typeof statistics)[number] }) {
  const Icon = item.icon;
  const isPositive = item.trend === "up";

  return (
    <div className="min-w-0 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${item.iconBg}`}
        >
          <Icon size={21} className={item.iconColor} />
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold sm:text-xs ${
            isPositive
              ? "bg-[#E8F7F0] text-[#08796D]"
              : "bg-[#FCEEF2] text-[#C45C79]"
          }`}
        >
          {isPositive ? (
            <ArrowUpRight size={13} />
          ) : (
            <ArrowDownRight size={13} />
          )}

          {item.change}
        </span>
      </div>

      <div className="mt-4 sm:mt-5">
        <p className="text-xs font-medium text-[#82958D] sm:text-sm">
          {item.title}
        </p>

        <h3 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#073B3A] sm:text-3xl">
          {item.value}
        </h3>

        <p className="mt-2 text-[11px] text-[#9AACA4] sm:text-xs">
          {item.description}
        </p>
      </div>
    </div>
  );
}

// Appointment Status Badge
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Confirmed: "bg-[#E8F7F0] text-[#08796D]",
    Pending: "bg-[#FFF5E8] text-[#B7791F]",
    Completed: "bg-[#EEF2FF] text-[#5265C7]",
    Cancelled: "bg-[#FCEEF2] text-[#C45C79]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold sm:text-xs ${
        styles[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

// Admin Dashboard Content
async function AdminDashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const role = (
    session.user as typeof session.user & {
      role?: string;
    }
  ).role;

  if (role !== "admin") {
    redirect(dashboardRoutes[role ?? ""] ?? "/login");
  }

  return (
    <AdminDashboardShell>
      <div className="w-full min-w-0 space-y-6 sm:space-y-8">
        {/* Page Heading */}
        <section className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#08796D] sm:text-xs sm:tracking-[0.18em]">
              Administration / Overview
            </p>

            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#073B3A] sm:text-3xl">
              Welcome to Admin Dashboard
            </h1>

            <p className="mt-2 max-w-xl text-xs leading-6 text-[#82958D] sm:text-sm">
              Monitor your healthcare platform and manage daily operations.
            </p>
          </div>

          <div className="flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#DCEAE3] bg-white px-3 py-2 text-xs font-medium text-[#526B61]">
            <Activity size={15} className="text-[#08796D]" />
            Dashboard Overview
          </div>
        </section>

        {/* Demo Data Notice */}
        <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[#F1E2BD] bg-[#FFFAED] p-3 sm:p-3.5">
          <Activity size={18} className="mt-0.5 shrink-0 text-[#B7791F]" />

          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#8A641D]">
              Preview Dashboard
            </p>

            <p className="mt-1 text-xs leading-5 text-[#9B7A3E]">
              The displayed statistics and records are sample data. Live backend
              integration will be added later.
            </p>
          </div>
        </div>

        {/* Statistics */}
        <section className="min-w-0">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-[#173E37]">
              Platform Statistics
            </h2>

            <p className="mt-1 text-xs text-[#91A39B]">
              Your platform at a glance
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            {statistics.map((item) => (
              <StatCard key={item.title} item={item} />
            ))}
          </div>
        </section>

        {/* Main Dashboard Grid */}
        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr] xl:gap-6">
          {/* Recent Appointments */}
          <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E4ECE7] bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-[#EDF2EF] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#173E37]">
                  Recent Appointments
                </h2>

                <p className="mt-1 text-xs text-[#91A39B]">
                  Latest patient appointments
                </p>
              </div>

              <button
                type="button"
                disabled
                className="inline-flex w-fit items-center gap-2 text-xs font-semibold text-[#08796D] opacity-60"
              >
                View All
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[620px] text-left">
                <thead className="bg-[#F8FAF9]">
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-[#91A39B]">
                    <th className="px-4 py-4 sm:px-5">Patient</th>
                    <th className="px-4 py-4 sm:px-5">Doctor</th>
                    <th className="px-4 py-4 sm:px-5">Date & Time</th>
                    <th className="px-4 py-4 sm:px-5">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EDF2EF]">
                  {appointments.map((appointment) => (
                    <tr
                      key={`${appointment.patient}-${appointment.time}`}
                      className="transition hover:bg-[#FAFCFB]"
                    >
                      <td className="px-4 py-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${appointment.avatar}`}
                          >
                            {appointment.initials}
                          </div>

                          <div className="min-w-0">
                            <p className="whitespace-nowrap text-sm font-semibold text-[#294A43]">
                              {appointment.patient}
                            </p>

                            <p className="mt-1 text-xs text-[#91A39B]">
                              {appointment.department}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 sm:px-5">
                        <p className="whitespace-nowrap text-sm text-[#526B61]">
                          {appointment.doctor}
                        </p>
                      </td>

                      <td className="px-4 py-4 sm:px-5">
                        <p className="whitespace-nowrap text-xs font-medium text-[#526B61]">
                          {appointment.date}
                        </p>

                        <p className="mt-1 text-xs text-[#91A39B]">
                          {appointment.time}
                        </p>
                      </td>

                      <td className="px-4 py-4 sm:px-5">
                        <StatusBadge status={appointment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#EDF2EF] px-4 py-3 sm:hidden">
              <p className="text-center text-[10px] text-[#91A39B]">
                Swipe horizontally to view all appointment details.
              </p>
            </div>
          </section>

          {/* Doctor Applications */}
          <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E4ECE7] bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF2EF] p-4 sm:p-5">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#173E37]">
                  Doctor Applications
                </h2>

                <p className="mt-1 text-xs text-[#91A39B]">
                  Applications awaiting review
                </p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF5E8] text-[#D58A31]">
                <UserRoundCheck size={20} />
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {/* Pending Applications */}
              <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-[#FFFAED] p-4">
                <div>
                  <p className="text-xs font-medium text-[#9B7A3E]">
                    Pending Applications
                  </p>

                  <h3 className="mt-1 text-3xl font-bold text-[#8A641D]">12</h3>
                </div>

                <Clock3 size={27} className="shrink-0 text-[#C18A35]" />
              </div>

              {/* Application List */}
              <div className="space-y-4">
                {applications.map((application) => (
                  <div
                    key={application.name}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F7F0] text-xs font-bold text-[#08796D]">
                      {application.initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#294A43]">
                        {application.name}
                      </p>

                      <p className="mt-1 text-xs text-[#91A39B]">
                        {application.specialty}
                      </p>
                    </div>

                    <span className="shrink-0 text-[10px] text-[#91A39B]">
                      {application.submitted}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCEAE3] py-3 text-sm font-semibold text-[#08796D] opacity-60"
              >
                Review Applications
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        </div>

        {/* Bottom Summary Cards */}
        <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F7F0] text-[#08796D] sm:h-12 sm:w-12">
              <CheckCircle2 size={23} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-[#82958D]">Completed Appointments</p>

              <h3 className="mt-1 text-2xl font-bold text-[#073B3A]">864</h3>
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#5265C7] sm:h-12 sm:w-12">
              <CreditCard size={23} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-[#82958D]">Successful Payments</p>

              <h3 className="mt-1 text-2xl font-bold text-[#073B3A]">1,092</h3>
            </div>
          </div>
        </section>
      </div>
    </AdminDashboardShell>
  );
}

// Loading Fallback
function DashboardFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#DCEAE3] border-t-[#08796D]" />

        <p className="mt-4 text-sm text-[#82958D]">
          Loading admin dashboard...
        </p>
      </div>
    </div>
  );
}

// Admin Dashboard Page
export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
