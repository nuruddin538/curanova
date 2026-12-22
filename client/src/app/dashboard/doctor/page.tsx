import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardList,
  Users,
  Video,
} from "lucide-react";

import { auth } from "@/lib/auth";
import DoctorDashboardShell from "@/components/dashboard/doctor-dashboard-shell";

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

// Preview statistics
const statistics = [
  {
    title: "Total Appointments",
    value: "248",
    description: "All-time appointments",
    icon: CalendarDays,
    iconBg: "bg-[#E8F7F0]",
    iconColor: "text-[#08796D]",
  },
  {
    title: "Today's Appointments",
    value: "08",
    description: "Scheduled for today",
    icon: Clock3,
    iconBg: "bg-[#FFF5E8]",
    iconColor: "text-[#D58A31]",
  },
  {
    title: "Completed Consultations",
    value: "186",
    description: "Successfully completed",
    icon: CheckCircle2,
    iconBg: "bg-[#EEF2FF]",
    iconColor: "text-[#5265C7]",
  },
  {
    title: "Total Patients",
    value: "152",
    description: "Patients in your records",
    icon: Users,
    iconBg: "bg-[#FCEEF2]",
    iconColor: "text-[#C45C79]",
  },
];

// Preview appointments
const appointments = [
  {
    name: "Sarah Ahmed",
    type: "Follow-up Consultation",
    time: "09:30 AM",
    mode: "Video Consultation",
    status: "Confirmed",
    initials: "SA",
    avatar: "bg-[#E8F7F0] text-[#08796D]",
  },
  {
    name: "Rahim Uddin",
    type: "General Consultation",
    time: "10:30 AM",
    mode: "In-person",
    status: "Pending",
    initials: "RU",
    avatar: "bg-[#EEF2FF] text-[#5265C7]",
  },
  {
    name: "Fatima Akter",
    type: "Follow-up Consultation",
    time: "11:30 AM",
    mode: "Video Consultation",
    status: "Confirmed",
    initials: "FA",
    avatar: "bg-[#FFF5E8] text-[#D58A31]",
  },
  {
    name: "Tanvir Hossain",
    type: "General Consultation",
    time: "02:00 PM",
    mode: "In-person",
    status: "Completed",
    initials: "TH",
    avatar: "bg-[#FCEEF2] text-[#C45C79]",
  },
];

const schedule = [
  {
    time: "09:30 AM",
    title: "Patient Consultation",
    patient: "Sarah Ahmed",
    color: "bg-[#08796D]",
  },
  {
    time: "10:30 AM",
    title: "Patient Consultation",
    patient: "Rahim Uddin",
    color: "bg-[#D58A31]",
  },
  {
    time: "11:30 AM",
    title: "Follow-up Session",
    patient: "Fatima Akter",
    color: "bg-[#5265C7]",
  },
];

// Statistics Card
function StatCard({ item }: { item: (typeof statistics)[number] }) {
  const Icon = item.icon;

  return (
    <div className="min-w-0 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md sm:p-5">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.iconBg}`}
      >
        <Icon size={21} className={item.iconColor} />
      </div>

      <div className="mt-4">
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

// Appointment Status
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

// Doctor Dashboard Content
async function DoctorDashboardContent() {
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

  if (role !== "doctor") {
    redirect(dashboardRoutes[role ?? ""] ?? "/login");
  }

  return (
    <div className="w-full min-w-0 space-y-6 sm:space-y-8">
      {/* Page Heading */}
      <section className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#08796D] sm:text-xs sm:tracking-[0.18em]">
            Doctor Portal / Overview
          </p>

          <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#073B3A] sm:text-3xl">
            Welcome to Your Dashboard
          </h1>

          <p className="mt-2 max-w-xl text-xs leading-6 text-[#82958D] sm:text-sm">
            Manage your appointments, patients, and consultation schedule from
            one place.
          </p>
        </div>

        <div className="flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#DCEAE3] bg-white px-3 py-2 text-xs font-medium text-[#526B61]">
          <Activity size={15} className="text-[#08796D]" />
          Doctor Overview
        </div>
      </section>

      {/* Preview Notice */}
      <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[#F1E2BD] bg-[#FFFAED] p-3 sm:p-3.5">
        <Activity size={18} className="mt-0.5 shrink-0 text-[#B7791F]" />

        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#8A641D]">
            Preview Dashboard
          </p>

          <p className="mt-1 text-xs leading-5 text-[#9B7A3E]">
            The displayed statistics, appointments, and schedule are sample
            data. Live backend integration will be added later.
          </p>
        </div>
      </div>

      {/* Statistics */}
      <section className="min-w-0">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#173E37]">Your Performance</h2>

          <p className="mt-1 text-xs text-[#91A39B]">
            A quick overview of your clinical activities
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
        {/* Today's Appointments */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E4ECE7] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#EDF2EF] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#173E37]">
                Today&apos;s Appointments
              </h2>

              <p className="mt-1 text-xs text-[#91A39B]">
                Your upcoming and completed consultations
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#E8F7F0] px-3 py-2 text-xs font-semibold text-[#08796D]">
              <CalendarDays size={14} />4 Appointments
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[590px] text-left">
              <thead className="bg-[#F8FAF9]">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-[#91A39B]">
                  <th className="px-4 py-4 sm:px-5">Patient</th>
                  <th className="px-4 py-4 sm:px-5">Time</th>
                  <th className="px-4 py-4 sm:px-5">Consultation</th>
                  <th className="px-4 py-4 sm:px-5">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EDF2EF]">
                {appointments.map((appointment) => (
                  <tr
                    key={`${appointment.name}-${appointment.time}`}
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
                            {appointment.name}
                          </p>

                          <p className="mt-1 text-xs text-[#91A39B]">
                            {appointment.type}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 sm:px-5">
                      <p className="whitespace-nowrap text-sm font-medium text-[#526B61]">
                        {appointment.time}
                      </p>
                    </td>

                    <td className="px-4 py-4 sm:px-5">
                      <div className="flex items-center gap-2 whitespace-nowrap text-xs text-[#526B61]">
                        {appointment.mode === "Video Consultation" ? (
                          <Video size={15} />
                        ) : (
                          <Users size={15} />
                        )}
                        {appointment.mode}
                      </div>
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

        {/* Upcoming Schedule */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E4ECE7] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[#EDF2EF] p-4 sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#173E37]">
                Upcoming Schedule
              </h2>

              <p className="mt-1 text-xs text-[#91A39B]">
                Your next consultation sessions
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#5265C7]">
              <Clock3 size={20} />
            </div>
          </div>

          <div className="space-y-5 p-4 sm:p-5">
            {schedule.map((item, index) => (
              <div
                key={`${item.patient}-${item.time}`}
                className="flex min-w-0 gap-3"
              >
                <div className="w-[76px] shrink-0 pt-1">
                  <p className="text-xs font-semibold text-[#526B61]">
                    {item.time}
                  </p>
                </div>

                <div className="relative flex min-w-0 flex-1 gap-3">
                  <div className="relative flex w-3 shrink-0 justify-center">
                    <div
                      className={`z-10 mt-1 h-3 w-3 rounded-full ${item.color}`}
                    />

                    {index !== schedule.length - 1 && (
                      <div className="absolute top-4 h-[calc(100%+12px)] w-px bg-[#E4ECE7]" />
                    )}
                  </div>

                  <div className="min-w-0 pb-1">
                    <p className="text-sm font-semibold text-[#294A43]">
                      {item.title}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#91A39B]">
                      {item.patient}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#EDF2EF] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-[#82958D]">
              <ClipboardList size={16} />
              <span>Schedule preview</span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Summary */}
      <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F7F0] text-[#08796D] sm:h-12 sm:w-12">
            <CheckCircle2 size={23} />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-[#82958D]">Confirmed Appointments</p>

            <h3 className="mt-1 text-2xl font-bold text-[#073B3A]">06</h3>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-[#E4ECE7] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF5E8] text-[#D58A31] sm:h-12 sm:w-12">
            <Clock3 size={23} />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-[#82958D]">Pending Appointments</p>

            <h3 className="mt-1 text-2xl font-bold text-[#073B3A]">02</h3>
          </div>
        </div>
      </section>
    </div>
  );
}

// Loading Fallback
function DashboardFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#DCEAE3] border-t-[#08796D]" />

        <p className="mt-4 text-sm text-[#82958D]">
          Loading doctor dashboard...
        </p>
      </div>
    </div>
  );
}

// Doctor Dashboard Page
export default function DoctorDashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DoctorDashboardContent />
    </Suspense>
  );
}
