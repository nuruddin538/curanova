"use client";

import { useCallback, useEffect, useState } from "react";

import {
  BadgeCheck,
  CalendarCheck2,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Star,
  UserRound,
  UserX,
  X,
} from "lucide-react";

import { toast } from "sonner";

import {
  getAdminDoctors,
  getAdminDoctorDetails,
  updateDoctorAccountStatus,
  updateDoctorBookingStatus,
  updateSpecialistVerification,
  type AdminDoctor,
  type AdminDoctorDetails,
  type DoctorVerificationStatus,
} from "@/lib/api/admin-doctors";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
] as const;

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getStatusClasses(status?: string) {
  switch (status) {
    case "approved":
    case "active":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";

    case "pending":
      return "bg-amber-50 text-amber-700 ring-amber-200";

    case "rejected":
    case "suspended":
    case "deleted":
      return "bg-red-50 text-red-700 ring-red-200";

    default:
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}

function StatusBadge({ status }: { status?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getStatusClasses(
        status
      )}`}
    >
      {status || "Unknown"}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-64 items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
        Loading doctors...
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
        <UserRound className="h-7 w-7 text-slate-400" />
      </div>

      <h3 className="text-base font-semibold text-slate-800">
        No doctors found
      </h3>

      <p className="mt-2 max-w-sm text-sm text-slate-500">
        No doctor records match your current search or filter.
      </p>
    </div>
  );
}

function DoctorDetailsModal({
  doctor,
  onClose,
}: {
  doctor: AdminDoctorDetails;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="doctor-details-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div>
            <h2
              id="doctor-details-title"
              className="text-lg font-bold text-slate-900"
            >
              Doctor details
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Professional profile and verification documents
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close doctor details"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-7 p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-xl font-bold text-teal-700">
              {(doctor.userId?.name || "D").charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-bold text-slate-900">
                {doctor.userId?.name || "Unnamed doctor"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {doctor.professionalTitle}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge status={doctor.verificationStatus} />
                <StatusBadge status={doctor.userId?.status} />

                {doctor.isSpecialistVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Specialist verified
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InfoItem label="Email" value={doctor.userId?.email} />
            <InfoItem label="Phone" value={doctor.userId?.phoneNumber} />
            <InfoItem label="License number" value={doctor.licenseNumber} />
            <InfoItem label="License country" value={doctor.licenseCountry} />
            <InfoItem
              label="Experience"
              value={`${doctor.experienceYears} years`}
            />
            <InfoItem label="Joined" value={formatDate(doctor.createdAt)} />
            <InfoItem
              label="Rating"
              value={`${doctor.averageRating?.toFixed(1) ?? "0.0"} (${
                doctor.totalReviews ?? 0
              } reviews)`}
            />
            <InfoItem
              label="Accepting patients"
              value={doctor.isAcceptingPatients ? "Yes" : "No"}
            />
          </div>

          <section>
            <h4 className="mb-3 font-semibold text-slate-900">Departments</h4>

            {doctor.departmentIds?.length ? (
              <div className="flex flex-wrap gap-2">
                {doctor.departmentIds.map((department) => (
                  <span
                    key={department._id}
                    className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-medium text-teal-700"
                  >
                    {department.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No departments assigned.</p>
            )}
          </section>

          <section>
            <h4 className="mb-3 font-semibold text-slate-900">
              Qualifications
            </h4>

            {doctor.qualifications?.length ? (
              <div className="space-y-3">
                {doctor.qualifications.map((qualification, index) => (
                  <div
                    key={`${qualification.degree}-${index}`}
                    className="rounded-xl border border-slate-100 p-4"
                  >
                    <p className="font-semibold text-slate-800">
                      {qualification.degree}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {qualification.institution}
                    </p>
                    {qualification.passingYear && (
                      <p className="mt-1 text-xs text-slate-400">
                        Passing year: {qualification.passingYear}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No qualifications provided.
              </p>
            )}
          </section>

          <section>
            <h4 className="mb-3 font-semibold text-slate-900">
              Verification documents
            </h4>

            {doctor.verificationDocuments?.length ? (
              <div className="space-y-3">
                {doctor.verificationDocuments.map((document, index) => (
                  <div
                    key={`${document.documentUrl}-${index}`}
                    className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-lg bg-slate-100 p-2">
                        <FileText className="h-5 w-5 text-slate-500" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {document.documentType}
                        </p>
                        <p className="text-xs text-slate-400">
                          Uploaded {formatDate(document.uploadedAt)}
                        </p>
                      </div>
                    </div>

                    <a
                      href={document.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-800"
                    >
                      Open document
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No verification documents available.
              </p>
            )}
          </section>

          {doctor.rejectionReason && (
            <section className="rounded-xl border border-red-100 bg-red-50 p-4">
              <h4 className="font-semibold text-red-800">Rejection reason</h4>
              <p className="mt-2 text-sm text-red-700">
                {doctor.rejectionReason}
              </p>
            </section>
          )}

          {doctor.reviewedAt && (
            <p className="text-xs text-slate-400">
              Last reviewed: {formatDate(doctor.reviewedAt)}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value || "Not provided"}
      </p>
    </div>
  );
}

type PendingAction =
  | {
      type: "specialist";
      doctor: AdminDoctor;
      nextValue: boolean;
    }
  | {
      type: "account";
      doctor: AdminDoctor;
      nextValue: "active" | "suspended";
    }
  | {
      type: "booking";
      doctor: AdminDoctor;
      nextValue: boolean;
    };

export default function AdminDoctorManagementClient() {
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DoctorVerificationStatus | "">("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedDoctor, setSelectedDoctor] =
    useState<AdminDoctorDetails | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );
  const [mutationLoading, setMutationLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadDoctors = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const response = await getAdminDoctors({
          page,
          limit,
          search,
          status,
        });

        setDoctors(response.data);
        setTotal(response.pagination.total);
        setTotalPages(Math.max(response.pagination.totalPages, 1));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load doctors.";

        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, search, status]
  );

  useEffect(() => {
    let cancelled = false;

    const fetchDoctors = async () => {
      if (cancelled) return;

      await loadDoctors();
    };

    void fetchDoctors();

    return () => {
      cancelled = true;
    };
  }, [loadDoctors]);

  const openDetails = async (doctorId: string) => {
    setDetailsLoading(true);
    setSelectedDoctor(null);

    try {
      const response = await getAdminDoctorDetails(doctorId);
      setSelectedDoctor(response.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load doctor details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const confirmAction = async () => {
    if (!pendingAction) return;

    setMutationLoading(true);

    try {
      if (pendingAction.type === "specialist") {
        await updateSpecialistVerification(
          pendingAction.doctor._id,
          pendingAction.nextValue
        );

        toast.success(
          pendingAction.nextValue
            ? "Specialist verification enabled."
            : "Specialist verification disabled."
        );
      } else if (pendingAction.type === "account") {
        await updateDoctorAccountStatus(
          pendingAction.doctor._id,
          pendingAction.nextValue
        );

        toast.success(
          pendingAction.nextValue === "suspended"
            ? "Doctor account suspended."
            : "Doctor account reactivated."
        );
      } else {
        await updateDoctorBookingStatus(
          pendingAction.doctor._id,
          pendingAction.nextValue
        );

        toast.success(
          pendingAction.nextValue
            ? "Doctor is now accepting bookings."
            : "Doctor booking availability disabled."
        );
      }

      setPendingAction(null);
      await loadDoctors(true);

      if (selectedDoctor?._id === pendingAction.doctor._id) {
        const response = await getAdminDoctorDetails(pendingAction.doctor._id);
        setSelectedDoctor(response.data);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The requested action failed."
      );
    } finally {
      setMutationLoading(false);
    }
  };

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-teal-700">
            Administration / Doctors
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Doctor Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review professional profiles and manage doctor accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDoctors(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total matching doctors</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {total.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <UserRound className="h-6 w-6 text-teal-700" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Current page</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {page}{" "}
                <span className="text-lg text-slate-400">/ {totalPages}</span>
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <ShieldCheck className="h-6 w-6 text-blue-700" />
            </div>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-semibold text-slate-900">Registered doctors</h2>
            <p className="mt-1 text-xs text-slate-500">
              Search, inspect and manage doctor profiles.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search doctors..."
                aria-label="Search doctors"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 sm:w-64"
              />
            </div>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as DoctorVerificationStatus | "");
                setPage(1);
              }}
              aria-label="Filter by verification status"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error && doctors.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <p className="font-semibold text-red-700">Unable to load doctors</p>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void loadDoctors(true)}
              className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Try again
            </button>
          </div>
        ) : doctors.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Doctor</th>
                    <th className="px-5 py-4 font-semibold">License</th>
                    <th className="px-5 py-4 font-semibold">Verification</th>
                    <th className="px-5 py-4 font-semibold">Account</th>
                    <th className="px-5 py-4 font-semibold">Specialist</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {doctors.map((doctor) => {
                    const accountStatus = doctor.userId?.status || "unknown";

                    const isSuspended = accountStatus === "suspended";

                    return (
                      <tr
                        key={doctor._id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-700">
                              {(doctor.userId?.name || "D")
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-52 truncate text-sm font-semibold text-slate-900">
                                {doctor.userId?.name || "Unnamed doctor"}
                              </p>
                              <p className="max-w-52 truncate text-xs text-slate-500">
                                {doctor.userId?.email || "No email"}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {doctor.professionalTitle}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {doctor.licenseNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {doctor.licenseCountry}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={doctor.verificationStatus} />
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={accountStatus} />
                        </td>

                        <td className="px-5 py-4">
                          {doctor.isSpecialistVerified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                              <BadgeCheck className="h-4 w-4" />
                              Verified
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Not verified
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="View doctor details"
                              aria-label={`View ${
                                doctor.userId?.name || "doctor"
                              } details`}
                              onClick={() => void openDetails(doctor._id)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            {doctor.verificationStatus === "approved" && (
                              <button
                                type="button"
                                title={
                                  doctor.isSpecialistVerified
                                    ? "Remove specialist verification"
                                    : "Verify specialist"
                                }
                                aria-label="Toggle specialist verification"
                                onClick={() =>
                                  setPendingAction({
                                    type: "specialist",
                                    doctor,
                                    nextValue: !doctor.isSpecialistVerified,
                                  })
                                }
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                              >
                                {doctor.isSpecialistVerified ? (
                                  <ShieldOff className="h-4 w-4" />
                                ) : (
                                  <BadgeCheck className="h-4 w-4" />
                                )}
                              </button>
                            )}

                            {doctor.verificationStatus === "approved" &&
                              accountStatus === "active" && (
                                <button
                                  type="button"
                                  title={
                                    doctor.isAcceptingPatients
                                      ? "Disable patient bookings"
                                      : "Enable patient bookings"
                                  }
                                  aria-label={
                                    doctor.isAcceptingPatients
                                      ? "Disable patient bookings"
                                      : "Enable patient bookings"
                                  }
                                  onClick={() =>
                                    setPendingAction({
                                      type: "booking",
                                      doctor,
                                      nextValue: !doctor.isAcceptingPatients,
                                    })
                                  }
                                  className={`rounded-lg p-2 transition ${
                                    doctor.isAcceptingPatients
                                      ? "text-emerald-700 hover:bg-emerald-50"
                                      : "text-amber-600 hover:bg-amber-50"
                                  }`}
                                >
                                  {doctor.isAcceptingPatients ? (
                                    <CalendarCheck2 className="h-4 w-4" />
                                  ) : (
                                    <CalendarX className="h-4 w-4" />
                                  )}
                                </button>
                              )}

                            {accountStatus === "active" ||
                            accountStatus === "suspended" ? (
                              <button
                                type="button"
                                title={
                                  isSuspended
                                    ? "Reactivate account"
                                    : "Suspend account"
                                }
                                aria-label={
                                  isSuspended
                                    ? "Reactivate doctor account"
                                    : "Suspend doctor account"
                                }
                                onClick={() =>
                                  setPendingAction({
                                    type: "account",
                                    doctor,
                                    nextValue: isSuspended
                                      ? "active"
                                      : "suspended",
                                  })
                                }
                                className={`rounded-lg p-2 transition ${
                                  isSuspended
                                    ? "text-emerald-600 hover:bg-emerald-50"
                                    : "text-red-500 hover:bg-red-50"
                                }`}
                              >
                                <UserX className="h-4 w-4" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-slate-500">
                Showing {startItem}–{endItem} of {total} doctors
              </p>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <span className="text-xs font-medium text-slate-600">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {detailsLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-4 shadow-xl">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
            <span className="text-sm font-medium text-slate-700">
              Loading doctor profile...
            </span>
          </div>
        </div>
      )}

      {selectedDoctor && (
        <DoctorDetailsModal
          doctor={selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
        />
      )}

      {pendingAction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50">
              {pendingAction.type === "specialist" ? (
                <Star className="h-6 w-6 text-amber-600" />
              ) : pendingAction.type === "booking" ? (
                pendingAction.nextValue ? (
                  <CalendarCheck2 className="h-6 w-6 text-emerald-600" />
                ) : (
                  <CalendarX className="h-6 w-6 text-amber-600" />
                )
              ) : (
                <ShieldCheck className="h-6 w-6 text-amber-600" />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900">Confirm action</h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {pendingAction.type === "specialist"
                ? `Are you sure you want to ${
                    pendingAction.nextValue ? "enable" : "disable"
                  } specialist verification for ${
                    pendingAction.doctor.userId?.name || "this doctor"
                  }?`
                : pendingAction.type === "booking"
                ? `Are you sure you want to ${
                    pendingAction.nextValue ? "enable" : "disable"
                  } patient bookings for ${
                    pendingAction.doctor.userId?.name || "this doctor"
                  }?`
                : `Are you sure you want to ${
                    pendingAction.nextValue === "suspended"
                      ? "suspend"
                      : "reactivate"
                  } ${
                    pendingAction.doctor.userId?.name || "this doctor's"
                  } account?`}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={mutationLoading}
                onClick={() => setPendingAction(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={mutationLoading}
                onClick={() => void confirmAction()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {mutationLoading && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
