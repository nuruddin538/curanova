"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import SaveSpecialistButton from "@/components/doctors/save-specialist-button";
import {
  Search,
  SlidersHorizontal,
  Star,
  Clock3,
  Video,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  LoaderCircle,
  UserRound,
} from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface Department {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
}

interface Doctor {
  id: string;
  name: string;
  avatarUrl: string | null;
  professionalTitle: string;
  qualifications: {
    degree: string;
    institution: string;
    passingYear?: number;
  }[];
  experienceYears: number;
  consultationFees: {
    online: number;
    inPerson: number;
  };
  consultationModes: ("online" | "in-person")[];
  languages: string[];
  averageRating: number;
  totalReviews: number;
  isAcceptingPatients: boolean;
  departments: {
    _id: string;
    name: string;
    slug: string;
  }[];
  clinics: {
    _id: string;
    name: string;
  }[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface DoctorResponse {
  success: boolean;
  message: string;
  data: Doctor[];
  pagination: Pagination;
}

const initialPagination: Pagination = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 0,
};

const formatFee = (amount: number) =>
  new Intl.NumberFormat("en-BD").format(amount);

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [pagination, setPagination] = useState<Pagination>(initialPagination);

  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [department, setDepartment] = useState("");
  const [minFee, setMinFee] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [sort, setSort] = useState("rating");

  const [loading, setLoading] = useState(true);
  const [departmentLoading, setDepartmentLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDepartments = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/home/departments`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load departments.");
        }

        const result = await response.json();

        if (active && result.success) {
          setDepartments(result.data ?? []);
        }
      } catch {
        if (active) {
          setDepartments([]);
        }
      } finally {
        if (active) {
          setDepartmentLoading(false);
        }
      }
    };

    void loadDepartments();

    return () => {
      active = false;
    };
  }, []);

  const loadDoctors = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "12",
          sort,
        });

        if (search.trim()) params.set("search", search.trim());
        if (city.trim()) params.set("city", city.trim());
        if (department) params.set("department", department);
        if (minFee !== "") params.set("minFee", minFee);
        if (maxFee !== "") params.set("maxFee", maxFee);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/doctors?${params.toString()}`,
          { cache: "no-store" }
        );

        const result: DoctorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to retrieve doctors.");
        }

        setDoctors(result.data ?? []);
        setPagination(result.pagination ?? initialPagination);
      } catch (err) {
        setDoctors([]);
        setPagination(initialPagination);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setLoading(false);
      }
    },
    [search, city, department, minFee, maxFee, sort]
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadDoctors(1);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [loadDoctors]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadDoctors(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCity("");
    setDepartment("");
    setMinFee("");
    setMaxFee("");
    setSort("rating");
  };

  return (
    <main className="min-h-screen bg-[#f7faf9]">
      {/* Page Hero */}
      <section className="relative overflow-hidden bg-[#073f3b] px-4 py-16 text-white sm:px-6 lg:py-20">
        <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-emerald-100">
              <Stethoscope size={16} />
              Trusted Healthcare Professionals
            </span>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Find the right doctor for your health.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-emerald-50/80 sm:text-lg">
              Explore verified medical specialists, compare consultation fees
              and find the right care for you.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-10 grid gap-3 rounded-2xl bg-white p-3 shadow-2xl shadow-black/10 md:grid-cols-[1.5fr_1fr_auto]"
          >
            <label className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <Search className="shrink-0 text-emerald-700" size={20} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Doctor name or specialty"
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>

            <label className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <MapPin className="shrink-0 text-emerald-700" size={20} />
              <input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="City"
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-7 py-3 font-semibold text-white transition hover:bg-emerald-800"
            >
              <Search size={18} />
              Find Doctors
            </button>
          </form>
        </div>
      </section>

      {/* Catalog */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Our Specialists
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Find your specialist
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {pagination.total} verified doctors available
            </p>
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-600">
            Sort by
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none focus:border-emerald-600"
            >
              <option value="rating">Top rated</option>
              <option value="reviews">Most reviewed</option>
              <option value="experience">Most experienced</option>
              <option value="fee-low">Fee: Low to high</option>
              <option value="fee-high">Fee: High to low</option>
            </select>
          </label>
        </div>

        <div className="grid gap-7 lg:grid-cols-[260px_1fr]">
          {/* Filters */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <SlidersHorizontal size={18} />
                Filters
              </h3>

              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
              >
                Clear all
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Department
                </label>

                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  disabled={departmentLoading}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-600"
                >
                  <option value="">All departments</option>
                  {departments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Minimum consultation fee
                </label>
                <input
                  type="number"
                  min="0"
                  value={minFee}
                  onChange={(event) => setMinFee(event.target.value)}
                  placeholder="e.g. 500"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Maximum consultation fee
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxFee}
                  onChange={(event) => setMaxFee(event.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800"
              >
                Apply Filters
              </button>
            </form>
          </aside>

          {/* Doctor Results */}
          <div>
            {loading ? (
              <div className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <div className="text-center">
                  <LoaderCircle
                    className="mx-auto animate-spin text-emerald-700"
                    size={34}
                  />
                  <p className="mt-3 text-sm text-slate-500">
                    Finding the right specialists...
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                <p className="font-semibold text-red-700">
                  Unable to load doctors
                </p>
                <p className="mt-2 text-sm text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadDoctors(pagination.page)}
                  className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            ) : doctors.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                <UserRound className="mx-auto text-slate-300" size={44} />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  No doctors found
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Try changing your search terms or filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 font-semibold text-emerald-700"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-5 xl:grid-cols-2">
                  {doctors.map((doctor) => (
                    <article
                      key={doctor.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="mb-3 flex justify-end">
                        <SaveSpecialistButton doctorId={doctor.id} />
                      </div>
                      <div className="flex gap-4">
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50">
                          {doctor.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={doctor.avatarUrl}
                              alt={doctor.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UserRound size={34} className="text-emerald-700" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                              <span className="inline-flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                Verified
                              </span>
                            </span>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                              <Star size={13} fill="currentColor" />
                              {doctor.averageRating.toFixed(1)}
                              <span className="font-normal text-slate-400">
                                ({doctor.totalReviews})
                              </span>
                            </span>
                          </div>

                          <h3 className="mt-2 truncate text-lg font-semibold text-slate-900">
                            {doctor.name}
                          </h3>

                          <p className="mt-1 text-sm text-emerald-700">
                            {doctor.professionalTitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            doctor.isAcceptingPatients
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {doctor.isAcceptingPatients
                            ? "Accepting patients"
                            : "Profile approved · Booking not enabled"}
                        </span>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {doctor.departments.map((item) => (
                          <span
                            key={item._id}
                            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600"
                          >
                            {item.name}
                          </span>
                        ))}
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3 border-y border-slate-100 py-4">
                        <div>
                          <p className="text-xs text-slate-400">Experience</p>
                          <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-700">
                            <Clock3 size={15} className="text-emerald-700" />
                            {doctor.experienceYears} years
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-400">
                            Online consultation
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-700">
                            ৳{formatFee(doctor.consultationFees.online)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {doctor.consultationModes.includes("online") && (
                          <span className="inline-flex items-center gap-1.5">
                            <Video size={14} />
                            Online
                          </span>
                        )}

                        {doctor.consultationModes.includes("in-person") && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={14} />
                            In-person
                          </span>
                        )}

                        {doctor.languages.length > 0 && (
                          <span>{doctor.languages.slice(0, 3).join(", ")}</span>
                        )}
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <Link
                          href={`/doctors/${doctor.id}`}
                          className="rounded-xl border border-emerald-700 px-3 py-3 text-center text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
                        >
                          View Profile
                        </Link>

                        {doctor.isAcceptingPatients ? (
                          <Link
                            href={`/appointments/book?doctorId=${doctor.id}`}
                            className="rounded-xl bg-emerald-700 px-3 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-800"
                          >
                            Book Appointment
                          </Link>
                        ) : (
                          <span
                            className="rounded-xl bg-slate-100 px-3 py-3 text-center text-sm font-semibold text-slate-400"
                            aria-disabled="true"
                          >
                            Booking unavailable
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-sm text-slate-500">
                      Page {pagination.page} of {pagination.totalPages}
                      {" · "}
                      {pagination.total} doctors
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => void loadDoctors(pagination.page - 1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={19} />
                      </button>

                      <span className="min-w-10 text-center text-sm font-semibold text-slate-700">
                        {pagination.page}
                      </span>

                      <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => void loadDoctors(pagination.page + 1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Next page"
                      >
                        <ChevronRight size={19} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
