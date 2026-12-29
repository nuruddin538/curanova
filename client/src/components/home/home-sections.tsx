"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  CalendarDays,
  HeartPulse,
  LoaderCircle,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  UserRound,
  Activity,
  Sparkles,
} from "lucide-react";

import {
  homeApi,
  type FeaturedDoctor,
  type HomeDepartment,
  type HomeMetrics,
} from "@/lib/home-api";

const departmentIcons: Record<
  string,
  ComponentType<{ size?: number; className?: string }>
> = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sparkles,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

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
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
        {description}
      </p>
    </div>
  );
}

function LoadingMessage() {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
      <LoaderCircle className="animate-spin text-emerald-700" size={20} />
      Loading CuraNova data...
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-100 bg-red-50 px-5 py-6 text-center text-sm text-red-700"
    >
      {message}
    </div>
  );
}

export default function HomeSections() {
  const [doctors, setDoctors] = useState<FeaturedDoctor[]>([]);
  const [departments, setDepartments] = useState<HomeDepartment[]>([]);
  const [metrics, setMetrics] = useState<HomeMetrics | null>(null);

  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(true);

  const [doctorsError, setDoctorsError] = useState("");
  const [departmentsError, setDepartmentsError] = useState("");
  const [metricsError, setMetricsError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDoctors = async () => {
      try {
        const data = await homeApi.getFeaturedDoctors();
        if (active) setDoctors(data);
      } catch (error) {
        if (active) {
          setDoctorsError(
            error instanceof Error
              ? error.message
              : "Unable to load featured doctors."
          );
        }
      } finally {
        if (active) setDoctorsLoading(false);
      }
    };

    const loadDepartments = async () => {
      try {
        const data = await homeApi.getDepartments();
        if (active) setDepartments(data);
      } catch (error) {
        if (active) {
          setDepartmentsError(
            error instanceof Error
              ? error.message
              : "Unable to load departments."
          );
        }
      } finally {
        if (active) setDepartmentsLoading(false);
      }
    };

    const loadMetrics = async () => {
      try {
        const data = await homeApi.getMetrics();
        if (active) setMetrics(data);
      } catch (error) {
        if (active) {
          setMetricsError(
            error instanceof Error
              ? error.message
              : "Unable to load healthcare metrics."
          );
        }
      } finally {
        if (active) setMetricsLoading(false);
      }
    };

    void loadDoctors();
    void loadDepartments();
    void loadMetrics();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {/* FEATURED MEDICAL SPECIALISTS */}
      <section
        id="how-it-works"
        className="bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-24 scroll-mt-24"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Meet our specialists"
            title="Care from professionals you can trust"
            description="Explore verified medical specialists who are accepting patients through CuraNova."
          />

          {doctorsLoading ? (
            <LoadingMessage />
          ) : doctorsError ? (
            <ErrorMessage message={doctorsError} />
          ) : doctors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <Stethoscope className="mx-auto text-emerald-700" size={32} />
              <h3 className="mt-4 font-semibold text-slate-900">
                Specialists are being onboarded
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Verified specialists accepting patients will appear here.
              </p>
              <Link
                href="/doctors"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
              >
                Explore all doctors <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <article
                  key={doctor.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-950/5"
                >
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <div
                        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 text-emerald-800"
                        style={
                          doctor.avatarUrl
                            ? {
                                backgroundImage: `url("${doctor.avatarUrl}")`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                            : undefined
                        }
                        aria-label={`${doctor.name} profile`}
                      >
                        {!doctor.avatarUrl && <UserRound size={30} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-slate-950">
                          {doctor.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                          {doctor.professionalTitle}
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
                          <Star size={14} fill="currentColor" />
                          <span className="font-semibold">
                            {doctor.averageRating.toFixed(1)}
                          </span>
                          <span className="text-slate-400">
                            ({doctor.totalReviews} reviews)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {doctor.departments.slice(0, 2).map((department) => (
                        <span
                          key={department._id}
                          className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                        >
                          {department.name}
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-900">
                          {doctor.experienceYears}
                        </span>{" "}
                        years of experience
                      </p>
                      <p>
                        Online consultation:{" "}
                        <span className="font-semibold text-slate-900">
                          ৳{doctor.consultationFees.online}
                        </span>
                      </p>
                      {doctor.qualifications[0] && (
                        <p className="line-clamp-1 text-xs text-slate-500">
                          {doctor.qualifications[0].degree} ·{" "}
                          {doctor.qualifications[0].institution}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/doctors/${doctor.id}`}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                    >
                      View profile <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              href="/doctors"
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              View all specialists <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* BROWSE BY DEPARTMENT */}
      <section
        id="departments"
        className="bg-[#f4faf7] px-5 py-20 sm:px-8 lg:px-12 lg:py-24 scroll-mt-24"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Find your specialty"
            title="Browse by department"
            description="Explore medical specialties and find the right professional for your healthcare needs."
          />

          {departmentsLoading ? (
            <LoadingMessage />
          ) : departmentsError ? (
            <ErrorMessage message={departmentsError} />
          ) : departments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              Active departments will appear here when they are available.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department) => {
                const Icon =
                  departmentIcons[department.slug.toLowerCase()] || Activity;

                return (
                  <Link
                    key={department.id}
                    href={`/doctors?department=${encodeURIComponent(
                      department.slug
                    )}`}
                    className="group flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white">
                      <Icon size={27} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-900">
                        {department.name}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-500">
                        {department.description}
                      </span>
                    </span>

                    <ArrowRight
                      size={18}
                      className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* HOW CURANOVA WORKS */}
      <section className="bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Simple healthcare journey"
            title="How CuraNova works"
            description="A straightforward way to connect with medical professionals and manage your consultation."
          />

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                number: "01",
                title: "Find a Doctor",
                description:
                  "Explore verified specialists by department and professional experience.",
                icon: Search,
              },
              {
                number: "02",
                title: "Pick a Slot",
                description:
                  "Choose an available consultation slot that suits your schedule.",
                icon: CalendarDays,
              },
              {
                number: "03",
                title: "Complete Payment",
                description:
                  "Complete your booking through the available secure payment options.",
                icon: ShieldCheck,
              },
              {
                number: "04",
                title: "Get Consultation",
                description:
                  "Connect with your healthcare professional for your consultation.",
                icon: Stethoscope,
              },
            ].map((step) => (
              <div key={step.number} className="relative">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <step.icon size={25} />
                </div>
                <p className="mt-6 text-xs font-bold tracking-widest text-emerald-700">
                  STEP {step.number}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-950">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST METRICS */}
      <section className="bg-emerald-950 px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              CuraNova in numbers
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">
              Building trust through connected care
            </h2>
            <p className="mt-4 text-sm leading-7 text-emerald-100/75">
              A transparent look at the healthcare activity recorded on our
              platform.
            </p>
          </div>

          {metricsLoading ? (
            <div className="flex justify-center py-8 text-emerald-100">
              <LoaderCircle className="animate-spin" size={24} />
            </div>
          ) : metricsError ? (
            <p className="text-center text-sm text-emerald-100">
              {metricsError}
            </p>
          ) : metrics ? (
            <div className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                value={metrics.verifiedDoctors.toLocaleString()}
                label="Verified doctors"
              />
              <Metric
                value={metrics.totalReviews.toLocaleString()}
                label="Reviews recorded"
              />
              <Metric
                value={
                  metrics.totalReviews > 0
                    ? `${metrics.averageRating.toFixed(1)} / 5`
                    : "Not rated"
                }
                label="Average doctor rating"
              />
              <Metric
                value={metrics.appointmentsRecorded.toLocaleString()}
                label="Appointments recorded"
              />
            </div>
          ) : null}

          <p className="mt-10 text-center text-xs text-emerald-100/60">
            Figures reflect records currently available in the CuraNova
            database. Appointment records are not necessarily completed
            consultations.
          </p>
        </div>
      </section>
    </>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-8">
      <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {value}
      </p>
      <p className="mt-3 text-sm text-emerald-100/75">{label}</p>
    </div>
  );
}

function SearchIcon({ size = 24 }: { size?: number }) {
  return <Stethoscope size={size} />;
}
