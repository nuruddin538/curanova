"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Baby,
  Bone,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  HeartPulse,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Video,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

interface Doctor {
  id: string;
  name: string;
  image: string | null;
  professionalTitle: string;
  qualifications: Array<{
    degree: string;
    institution: string;
    passingYear?: number;
  }>;
  experienceYears: number;
  consultationFees: {
    online: number;
    inPerson: number;
  };
  consultationModes: string[];
  languages: string[];
  averageRating: number;
  totalReviews: number;
  departments: Array<{
    id: string;
    name: string;
    slug: string;
    icon: string | null;
    image: string | null;
  }>;
}

interface Department {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  image: string | null;
}

interface HomeMetrics {
  verifiedDoctors: number;
  patientReviews: number;
  averageRating: number;
  appointmentsRecorded: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

const departmentIcons: Record<string, typeof HeartPulse> = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sparkles,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

const steps = [
  {
    number: "01",
    title: "Find a Doctor",
    description:
      "Explore verified medical specialists by department, expertise, and location.",
    icon: Search,
  },
  {
    number: "02",
    title: "Pick Your Slot",
    description:
      "Choose a convenient available appointment slot that fits your schedule.",
    icon: CalendarCheck,
  },
  {
    number: "03",
    title: "Instant Payment",
    description:
      "Complete your booking through a secure and convenient payment process.",
    icon: ShieldCheck,
  },
  {
    number: "04",
    title: "Get Consultation",
    description:
      "Meet your doctor online or in person and take the next step in your care.",
    icon: Video,
  },
];

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
        {eyebrow}
      </p>
      <h2 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
        {description}
      </p>
    </div>
  );
}

function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/10">
      <div className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-100">
        {doctor.image ? (
          <img
            src={doctor.image}
            alt={doctor.name}
            className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm">
            <Stethoscope size={42} strokeWidth={1.4} />
          </div>
        )}

        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm">
          <ShieldCheck size={14} />
          Verified
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-slate-900">
              {doctor.name}
            </h3>
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {doctor.professionalTitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-sm font-semibold text-amber-700">
            <Star size={14} fill="currentColor" />
            {doctor.averageRating.toFixed(1)}
          </div>
        </div>

        <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {doctor.qualifications
            .map((qualification) => qualification.degree)
            .join(" • ") || "Qualified medical professional"}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {doctor.departments.slice(0, 2).map((department) => (
            <span
              key={department.id}
              className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
            >
              {department.name}
            </span>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">Experience</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {doctor.experienceYears} years
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Patient reviews</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {doctor.totalReviews}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Online consultation</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {formatPrice(doctor.consultationFees.online)}
            </p>
          </div>
          <Link
            href={`/doctors/${doctor.id}`}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            View Profile
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function HomeSections() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [metrics, setMetrics] = useState<HomeMetrics | null>(null);

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  const [doctorError, setDoctorError] = useState("");
  const [departmentError, setDepartmentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadDoctors = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/doctors/featured?page=1&limit=6`,
          { signal: controller.signal, cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Unable to load featured specialists.");
        }

        const result: ApiResponse<Doctor[]> = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Unable to load doctors.");
        }

        setDoctors(result.data);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          setDoctorError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoadingDoctors(false);
      }
    };

    const loadDepartments = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/departments`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load departments.");
        }

        const result: ApiResponse<Department[]> = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Unable to load departments.");
        }

        setDepartments(result.data);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          setDepartmentError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoadingDepartments(false);
      }
    };

    const loadMetrics = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/doctors/home-metrics`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load platform metrics.");
        }

        const result: ApiResponse<HomeMetrics> = await response.json();

        if (result.success) setMetrics(result.data);
      } catch {
        // Metrics are supplementary; the rest of the page remains usable.
      } finally {
        if (!controller.signal.aborted) setLoadingMetrics(false);
      }
    };

    void loadDoctors();
    void loadDepartments();
    void loadMetrics();

    return () => controller.abort();
  }, []);

  const metricItems = useMemo(
    () => [
      {
        label: "Verified doctors",
        value: metrics?.verifiedDoctors ?? 0,
        suffix: "+",
        icon: ShieldCheck,
      },
      {
        label: "Patient reviews",
        value: metrics?.patientReviews ?? 0,
        suffix: "+",
        icon: MessageCircle,
      },
      {
        label: "Average doctor rating",
        value: metrics?.averageRating ?? 0,
        suffix: "/5",
        icon: Star,
      },
      {
        label: "Appointments recorded",
        value: metrics?.appointmentsRecorded ?? 0,
        suffix: "+",
        icon: CalendarCheck,
      },
    ],
    [metrics]
  );

  return (
    <>
      {/* FEATURED MEDICAL SPECIALISTS */}
      <section className="bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
                Meet our specialists
              </p>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                Care from doctors you can trust
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
                Discover verified medical professionals ready to support your
                healthcare journey.
              </p>
            </div>

            <Link
              href="/doctors"
              className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-emerald-800 transition hover:text-emerald-950"
            >
              Explore all doctors
              <ArrowRight size={17} />
            </Link>
          </div>

          {loadingDoctors ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[470px] animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                />
              ))}
            </div>
          ) : doctorError ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center">
              <p className="font-medium text-red-800">{doctorError}</p>
              <p className="mt-2 text-sm text-red-600">
                Please try again later.
              </p>
            </div>
          ) : doctors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <Stethoscope className="mx-auto text-emerald-700" size={34} />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Featured specialists are coming soon
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Approved doctors who are accepting patients will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BROWSE BY DEPARTMENT */}
      <section className="bg-[#f5faf8] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Find the right care"
            title="Browse by medical specialty"
            description="Explore medical departments and connect with specialists who understand your healthcare needs."
          />

          {loadingDepartments ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-48 animate-pulse rounded-2xl bg-white"
                />
              ))}
            </div>
          ) : departmentError ? (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-red-700">
              {departmentError}
            </p>
          ) : departments.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-600">
              Departments will appear here once they are added and activated.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department) => {
                const Icon = departmentIcons[department.slug] || Stethoscope;

                return (
                  <Link
                    key={department.id}
                    href={`/doctors?department=${encodeURIComponent(
                      department.slug
                    )}`}
                    className="group flex min-h-48 flex-col rounded-2xl border border-emerald-100/80 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-950/5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white">
                        <Icon size={24} strokeWidth={1.7} />
                      </span>
                      <ArrowUpRight
                        size={19}
                        className="text-slate-400 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-emerald-700"
                      />
                    </div>

                    <h3 className="mt-6 text-lg font-semibold text-slate-900">
                      {department.name}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                      {department.description ||
                        `Explore verified ${department.name.toLowerCase()} specialists.`}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* HOW CURANOVA WORKS */}
      <section className="overflow-hidden bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Simple healthcare journey"
            title="How CuraNova works"
            description="From finding the right specialist to receiving care, your healthcare journey is designed to be simple and convenient."
          />

          <div className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="absolute left-[12%] right-[12%] top-9 hidden border-t border-dashed border-emerald-200 lg:block" />

            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div key={step.number} className="relative text-center">
                  <div className="relative mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-800 shadow-sm">
                    <Icon size={29} strokeWidth={1.6} />
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-emerald-700 text-[10px] font-bold text-white">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-6 text-lg font-semibold text-slate-900">
                    {step.title}
                  </h3>

                  <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-slate-600">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TRUST METRICS */}
      <section className="bg-[#073d36] px-5 py-16 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-200">
              CuraNova by the numbers
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">
              Trust built through better care
            </h2>
            <p className="mt-4 text-sm leading-7 text-emerald-100/80">
              Platform figures are calculated from available doctor, review, and
              appointment records.
            </p>
          </div>

          {loadingMetrics ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-32 animate-pulse rounded-2xl bg-white/10"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {metricItems.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-7 text-center"
                  >
                    <Icon className="mx-auto text-emerald-200" size={25} />
                    <p className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                      {item.value.toLocaleString("en-BD")}
                      {item.suffix}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-emerald-100/80 sm:text-sm">
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* PATIENT FEEDBACK */}
      <section className="bg-[#f5faf8] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Patient experiences"
            title="Stories that matter"
            description="Real patient experiences help us understand how we can continue improving the care journey."
          />

          <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-100 bg-white px-6 py-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <MessageCircle size={26} />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-slate-900">
              Patient stories are on their way
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-600">
              Patient feedback will be displayed here after it has been
              collected and approved for public display.
            </p>
            <Link
              href="/doctors"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              Find a specialist
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-white px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 rounded-3xl bg-emerald-50 px-7 py-10 text-center sm:px-12 lg:flex-row lg:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Your health matters
            </p>
            <h2 className="mt-3 font-serif text-2xl font-semibold text-slate-900 sm:text-3xl">
              Ready to find the right doctor?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Take the next step toward convenient, connected healthcare with
              CuraNova.
            </p>
          </div>

          <Link
            href="/doctors"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Browse doctors
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </>
  );
}
