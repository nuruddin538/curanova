"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Languages,
  LoaderCircle,
  MapPin,
  Star,
  Stethoscope,
  UserRound,
  Video,
} from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DoctorProfile = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string;
  professionalTitle: string;
  qualifications: {
    degree: string;
    institution: string;
    passingYear?: number;
  }[];
  experienceYears: number;
  consultationFees: { online: number; inPerson: number };
  consultationModes: ("online" | "in-person")[];
  languages: string[];
  averageRating: number;
  totalReviews: number;
  isAcceptingPatients: boolean;
  isSpecialistVerified: boolean;
  departments: { _id: string; name: string; slug: string }[];
  clinics: {
    _id: string;
    name: string;
    slug?: string;
    address?: { city?: string; district?: string };
  }[];
};

function formatFee(amount: number) {
  return new Intl.NumberFormat("en-BD").format(amount);
}

export default function DoctorProfileClient({
  doctorId,
}: {
  doctorId: string;
}) {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadProfile = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/doctors/${encodeURIComponent(doctorId)}`,
          { cache: "no-store", signal: controller.signal }
        );
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Unable to load this doctor profile."
          );
        }
        setDoctor(result.data as DoctorProfile);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load this doctor profile."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProfile();
    return () => controller.abort();
  }, [doctorId]);

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center gap-3 bg-slate-50 text-slate-600">
        <LoaderCircle className="animate-spin text-emerald-700" /> Loading
        doctor profile...
      </main>
    );
  }

  if (error || !doctor) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
        <Stethoscope size={42} className="text-emerald-700" />
        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          Doctor profile unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {error || "This verified doctor profile could not be found."}
        </p>
        <Link
          href="/doctors"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} /> Back to doctors
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6faf8] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/doctors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
        >
          <ArrowLeft size={17} /> Back to specialists
        </Link>

        <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-32 bg-gradient-to-r from-teal-900 via-emerald-800 to-cyan-800 sm:h-40" />
          <div className="px-5 pb-7 sm:px-8">
            <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div
                  className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-emerald-50 text-emerald-800 shadow-md sm:size-28"
                  style={
                    doctor.avatarUrl
                      ? {
                          backgroundImage: `url("${doctor.avatarUrl}")`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : undefined
                  }
                >
                  {!doctor.avatarUrl && <UserRound size={42} />}
                </div>
                <div className="min-w-0 pb-1">
                  <h1 className="text-xl font-extrabold text-slate-950 sm:text-3xl">
                    {doctor.name}
                  </h1>
                  <p className="mt-1 text-sm font-medium text-emerald-800 sm:text-base">
                    {doctor.professionalTitle}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pb-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 size={14} /> Verified doctor
                </span>
                {doctor.isSpecialistVerified && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800">
                    <Award size={14} /> Specialist verified
                  </span>
                )}
              </div>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-amber-600">
                  <Star size={16} fill="currentColor" />
                  <strong>{doctor.averageRating.toFixed(1)}</strong>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {doctor.totalReviews} patient reviews
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Clock3 size={16} />
                  <strong>{doctor.experienceYears} years</strong>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Professional experience
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Stethoscope size={16} />
                  <strong>{doctor.departments.length} departments</strong>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Verified practice areas
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
              <div className="space-y-7">
                <section>
                  <h2 className="text-lg font-bold text-slate-900">
                    About the doctor
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                    {doctor.bio ||
                      "This doctor has not added a professional biography yet."}
                  </p>
                </section>
                <section>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <GraduationCap size={20} className="text-emerald-700" />{" "}
                    Qualifications
                  </h2>
                  <div className="mt-3 space-y-3">
                    {doctor.qualifications.map((qualification, index) => (
                      <div
                        key={`${qualification.degree}-${index}`}
                        className="rounded-xl border border-slate-100 p-4"
                      >
                        <p className="font-semibold text-slate-900">
                          {qualification.degree}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {qualification.institution}
                          {qualification.passingYear
                            ? ` · ${qualification.passingYear}`
                            : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h2 className="text-lg font-bold text-slate-900">
                    Medical departments
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {doctor.departments.map((department) => (
                      <span
                        key={department._id}
                        className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
                      >
                        {department.name}
                      </span>
                    ))}
                  </div>
                </section>
                {doctor.clinics.length > 0 && (
                  <section>
                    <h2 className="text-lg font-bold text-slate-900">
                      Associated clinics
                    </h2>
                    <div className="mt-3 space-y-2">
                      {doctor.clinics.map((clinic) => (
                        <div
                          key={clinic._id}
                          className="flex items-center gap-2 rounded-xl border border-slate-100 p-3 text-sm text-slate-700"
                        >
                          <MapPin size={16} className="text-emerald-700" />
                          {clinic.name}
                          {clinic.address?.city
                            ? ` · ${clinic.address.city}`
                            : ""}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <aside className="h-fit rounded-2xl border border-slate-200 p-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Consultation details
                </h2>
                <div className="mt-4 space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Online fee</span>
                    <strong className="text-slate-900">
                      ৳{formatFee(doctor.consultationFees.online)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">In-person fee</span>
                    <strong className="text-slate-900">
                      ৳{formatFee(doctor.consultationFees.inPerson)}
                    </strong>
                  </div>
                  <div className="border-t border-slate-100 pt-4">
                    <p className="font-semibold text-slate-800">
                      Consultation modes
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {doctor.consultationModes.map((mode) => (
                        <span
                          key={mode}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700"
                        >
                          {mode === "online" ? (
                            <Video size={13} />
                          ) : (
                            <MapPin size={13} />
                          )}
                          {mode === "online" ? "Online" : "In-person"}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-slate-100 pt-4">
                    <p className="flex items-center gap-2 font-semibold text-slate-800">
                      <Languages size={16} /> Languages
                    </p>
                    <p className="mt-2 text-slate-600">
                      {doctor.languages.join(", ") || "Not specified"}
                    </p>
                  </div>
                </div>
                {doctor.isAcceptingPatients ? (
                  <Link
                    href={`/appointments/book?doctorId=${doctor.id}`}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800"
                  >
                    <CalendarDays size={17} /> Book appointment
                  </Link>
                ) : (
                  <div className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800">
                    This doctor is verified but is not accepting bookings yet.
                  </div>
                )}
              </aside>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
