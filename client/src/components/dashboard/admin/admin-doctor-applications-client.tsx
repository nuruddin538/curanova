"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  Filter,
  Loader2,
  Home,
  LayoutDashboard,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import {
  getAdminDoctorApplication,
  getAdminDoctorApplications,
  reviewAdminDoctorApplication,
  type AdminDoctorApplication,
  type ApplicationRole,
  type ApplicationStatus,
} from "@/lib/api/admin-doctor-applications";

type StatusFilter = ApplicationStatus | "all";
type RoleFilter = ApplicationRole | "all";

const PAGE_SIZE = 10;

function getApplicantName(application: AdminDoctorApplication) {
  if (typeof application.userId === "string") return "Applicant";
  return application.userId?.name || application.userId?.email || "Applicant";
}

function getApplicantEmail(application: AdminDoctorApplication) {
  return typeof application.userId === "string"
    ? ""
    : application.userId?.email || "";
}

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  };

  const icons = {
    pending: Clock3,
    approved: CheckCircle2,
    rejected: XCircle,
  };

  const Icon = icons[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status]}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-words text-sm font-medium text-slate-800 sm:max-w-[65%] sm:text-right">
        {value === undefined || value === null || value === ""
          ? "Not provided"
          : value}
      </span>
    </div>
  );
}

function ApplicationDetails({
  application,
  onClose,
  onReview,
  reviewing,
}: {
  application: AdminDoctorApplication;
  onClose: () => void;
  onReview: (action: "approve" | "reject") => void;
  reviewing: boolean;
}) {
  const isDoctor = application.requestedRole === "doctor";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Application review
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Applicant details
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-7">
          <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
              {isDoctor ? <Stethoscope size={26} /> : <Building2 size={26} />}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-bold text-slate-900">
                {getApplicantName(application)}
              </h3>
              <p className="break-all text-sm text-slate-500">
                {getApplicantEmail(application) || "Email not available"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={application.status} />
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-slate-600 ring-1 ring-slate-200">
                  {application.requestedRole}
                </span>
              </div>
            </div>
          </div>

          <section className="mb-6">
            <h3 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
              <UserRound size={17} className="text-teal-600" />
              Application information
            </h3>

            <div className="rounded-xl border border-slate-200 px-4">
              <DetailRow label="Application ID" value={application._id} />
              <DetailRow
                label="Submitted"
                value={formatDate(application.createdAt)}
              />
              <DetailRow
                label="Applicant role"
                value={application.requestedRole}
              />

              {isDoctor ? (
                <>
                  <DetailRow
                    label="Professional title"
                    value={application.professionalTitle}
                  />
                  {application.profileImageUrl && (
                    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 sm:flex-row sm:items-start sm:justify-between">
                      <span className="text-sm text-slate-500">
                        Profile image
                      </span>
                      <a
                        href={application.profileImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-sm font-semibold text-teal-700 underline sm:max-w-[65%] sm:text-right"
                      >
                        View submitted image
                      </a>
                    </div>
                  )}
                  <DetailRow
                    label="Medical license"
                    value={application.licenseNumber}
                  />
                  <DetailRow
                    label="License country"
                    value={application.licenseCountry}
                  />
                  <DetailRow
                    label="Experience"
                    value={
                      application.experienceYears !== undefined
                        ? `${application.experienceYears} years`
                        : undefined
                    }
                  />
                  <DetailRow
                    label="Online consultation fee"
                    value={application.consultationFees?.online}
                  />
                  <DetailRow
                    label="In-person consultation fee"
                    value={application.consultationFees?.inPerson}
                  />
                  <DetailRow
                    label="Consultation modes"
                    value={application.consultationModes?.join(", ")}
                  />
                </>
              ) : (
                <>
                  <DetailRow
                    label="Clinic name"
                    value={application.clinicName}
                  />
                  <DetailRow
                    label="Clinic address"
                    value={application.clinicAddress}
                  />
                  <DetailRow
                    label="Clinic phone"
                    value={application.clinicPhone}
                  />
                  <DetailRow
                    label="Registration number"
                    value={application.clinicRegistrationNumber}
                  />
                </>
              )}
            </div>
          </section>

          {isDoctor && (
            <>
              <section className="mb-6">
                <h3 className="mb-3 font-bold text-slate-900">
                  Qualifications
                </h3>

                {application.qualifications?.length ? (
                  <div className="space-y-2">
                    {application.qualifications.map((item, index) => (
                      <div
                        key={`${item.degree}-${index}`}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <p className="font-semibold text-slate-800">
                          {item.degree}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {item.institution}
                        </p>
                        {item.passingYear && (
                          <p className="mt-1 text-xs text-slate-400">
                            Passing year: {item.passingYear}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    No qualifications provided.
                  </p>
                )}
              </section>

              <section className="mb-6">
                <h3 className="mb-3 font-bold text-slate-900">Departments</h3>
                <div className="flex flex-wrap gap-2">
                  {application.departmentIds?.length ? (
                    application.departmentIds.map((department) => (
                      <span
                        key={department._id}
                        className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-700"
                      >
                        {department.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">
                      No departments provided.
                    </span>
                  )}
                </div>
              </section>
            </>
          )}

          {application.applicantMessage && (
            <section className="mb-6">
              <h3 className="mb-2 font-bold text-slate-900">
                Applicant message
              </h3>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                {application.applicantMessage}
              </p>
            </section>
          )}

          <section className="mb-6">
            <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
              <FileText size={17} className="text-teal-600" />
              Verification documents
            </h3>

            {application.verificationDocuments?.length ? (
              <div className="space-y-2">
                {application.verificationDocuments.map((document, index) => (
                  <div
                    key={`${document.documentUrl}-${index}`}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                        <FileText size={19} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {document.documentType}
                        </p>
                        <p className="text-xs text-slate-400">
                          Verification document
                        </p>
                      </div>
                    </div>

                    <a
                      href={document.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
                    >
                      View document
                      <ExternalLink size={14} />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                No verification documents were submitted.
              </p>
            )}
          </section>

          {application.status === "rejected" && application.rejectionReason && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-bold text-rose-800">
                Rejection reason
              </p>
              <p className="mt-1 text-sm text-rose-700">
                {application.rejectionReason}
              </p>
            </div>
          )}
        </div>

        {application.status === "pending" && (
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              disabled={reviewing}
              onClick={() => onReview("reject")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <XCircle size={17} />
              Reject application
            </button>
            <button
              type="button"
              disabled={reviewing}
              onClick={() => onReview("approve")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              {reviewing ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Check size={17} />
              )}
              Approve application
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDoctorApplicationsClient({
  initialRole = "doctor",
}: {
  initialRole?: RoleFilter;
}) {
  const [applications, setApplications] = useState<AdminDoctorApplication[]>(
    []
  );
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [requestedRole, setRequestedRole] = useState<RoleFilter>(initialRole);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedApplication, setSelectedApplication] =
    useState<AdminDoctorApplication | null>(null);

  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const loadApplications = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setRefreshing(true);

      try {
        const response = await getAdminDoctorApplications({
          page,
          limit: PAGE_SIZE,
          status,
          requestedRole,
        });

        setApplications(response.data);
        setTotal(response.pagination.total);
        setTotalPages(Math.max(response.pagination.totalPages, 1));
        setError("");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load applications.";

        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, status, requestedRole]
  );

  useEffect(() => {
    let cancelled = false;

    const fetchApplications = async () => {
      try {
        const response = await getAdminDoctorApplications({
          page,
          limit: PAGE_SIZE,
          status,
          requestedRole,
        });

        if (cancelled) return;

        setApplications(response.data);
        setTotal(response.pagination.total);
        setTotalPages(Math.max(response.pagination.totalPages, 1));
        setError("");
      } catch (err) {
        if (cancelled) return;

        const message =
          err instanceof Error ? err.message : "Unable to load applications.";

        setError(message);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchApplications();

    return () => {
      cancelled = true;
    };
  }, [page, status, requestedRole]);

  const openApplication = async (applicationId: string) => {
    try {
      const response = await getAdminDoctorApplication(applicationId);
      setSelectedApplication(response.data);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to load application details."
      );
    }
  };

  const handleReview = async () => {
    if (!selectedApplication || !reviewAction || reviewing) return;

    if (reviewAction === "reject" && rejectionReason.trim().length < 5) {
      toast.error(
        "Please provide a rejection reason of at least 5 characters."
      );
      return;
    }

    setReviewing(true);

    try {
      const payload =
        reviewAction === "approve"
          ? { action: "approve" as const }
          : {
              action: "reject" as const,
              rejectionReason: rejectionReason.trim(),
            };

      const response = await reviewAdminDoctorApplication(
        selectedApplication._id,
        payload
      );

      toast.success(response.message);

      setReviewAction(null);
      setRejectionReason("");
      setSelectedApplication(null);

      await loadApplications();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to review this application."
      );
    } finally {
      setReviewing(false);
    }
  };

  const changeStatus = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const changeRole = (value: RoleFilter) => {
    setRequestedRole(value);
    setPage(1);
  };

  const pendingCount = status === "pending" ? total : undefined;

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-teal-700">
            <ShieldCheck size={17} />
            Administration
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {requestedRole === "operator"
              ? "Operator Applications"
              : requestedRole === "all"
              ? "Role Applications"
              : "Doctor Applications"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review doctor and operator applications, verify submitted
            information and documents, and manage role approvals.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
          >
            <Home size={16} />
            Home
          </Link>
          <Link
            href="/dashboard/admin"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 shadow-sm transition hover:bg-teal-100"
          >
            <LayoutDashboard size={16} />
            Dashboard
          </Link>
          <button
            type="button"
            onClick={() => void loadApplications(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Applications found
            </span>
            <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
              <FileText size={19} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : total}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Based on selected filters
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Current status
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
              <Clock3 size={19} />
            </div>
          </div>
          <p className="mt-3 text-xl font-bold capitalize text-slate-900">
            {status === "all" ? "All statuses" : status}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {pendingCount !== undefined
              ? `${pendingCount} pending in this filter`
              : "Change the status filter to review pending items"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Application type
            </span>
            <div className="rounded-xl bg-violet-50 p-2 text-violet-700">
              {requestedRole === "operator" ? (
                <Building2 size={19} />
              ) : (
                <Stethoscope size={19} />
              )}
            </div>
          </div>
          <p className="mt-3 text-xl font-bold capitalize text-slate-900">
            {requestedRole === "all" ? "All types" : requestedRole}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Applications matching selected type
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Application submissions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select an application to inspect its details and documents.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
              <Filter size={16} className="text-slate-400" />
              <span className="text-xs font-medium text-slate-500">Status</span>
              <select
                value={status}
                onChange={(event) =>
                  changeStatus(event.target.value as StatusFilter)
                }
                className="min-w-0 bg-transparent text-sm font-semibold text-slate-700 outline-none"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
              <Activity size={16} className="text-slate-400" />
              <span className="text-xs font-medium text-slate-500">Type</span>
              <select
                value={requestedRole}
                onChange={(event) =>
                  changeRole(event.target.value as RoleFilter)
                }
                className="min-w-0 bg-transparent text-sm font-semibold text-slate-700 outline-none"
              >
                <option value="doctor">Doctor</option>
                <option value="operator">Operator</option>
                <option value="all">All types</option>
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-rose-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-rose-800">
                Unable to load applications
              </p>
              <p className="mt-1 break-words text-sm text-rose-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadApplications(true)}
              className="shrink-0 text-sm font-semibold text-rose-700 underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-3">
            <Loader2 size={30} className="animate-spin text-teal-600" />
            <p className="text-sm text-slate-500">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-400">
              <Search size={28} />
            </div>
            <h3 className="font-bold text-slate-800">No applications found</h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              There are no applications matching your selected filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Applicant</th>
                    <th className="px-6 py-4 font-semibold">Type</th>
                    <th className="px-6 py-4 font-semibold">Submitted</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((application) => (
                    <tr
                      key={application._id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">
                          {getApplicantName(application)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getApplicantEmail(application) ||
                            "Email unavailable"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-2 text-sm capitalize text-slate-700">
                          {application.requestedRole === "doctor" ? (
                            <Stethoscope size={16} className="text-teal-600" />
                          ) : (
                            <Building2 size={16} className="text-violet-600" />
                          )}
                          {application.requestedRole}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(application.createdAt)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={application.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void openApplication(application._id)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-teal-700 transition hover:border-teal-200 hover:bg-teal-50"
                        >
                          Review
                          <ArrowRight size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 md:hidden">
              {applications.map((application) => (
                <article
                  key={application._id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900">
                        {getApplicantName(application)}
                      </h3>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        {getApplicantEmail(application) || "Email unavailable"}
                      </p>
                    </div>
                    <StatusBadge status={application.status} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 capitalize">
                      {application.requestedRole === "doctor" ? (
                        <Stethoscope size={14} />
                      ) : (
                        <Building2 size={14} />
                      )}
                      {application.requestedRole}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} />
                      {formatDate(application.createdAt)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void openApplication(application._id)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700 transition hover:bg-teal-100"
                  >
                    Review application
                    <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {applications.length ? (page - 1) * PAGE_SIZE + 1 : 0}
            {"–"}
            {Math.min(page * PAGE_SIZE, total)} of {total} applications
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={15} />
              Previous
            </button>
            <span className="min-w-16 text-center text-sm font-semibold text-slate-700">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {selectedApplication && (
        <ApplicationDetails
          application={selectedApplication}
          onClose={() => setSelectedApplication(null)}
          reviewing={reviewing}
          onReview={(action) => setReviewAction(action)}
        />
      )}

      {reviewAction && selectedApplication && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div
              className={`mb-4 flex size-12 items-center justify-center rounded-xl ${
                reviewAction === "approve"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              {reviewAction === "approve" ? (
                <CheckCircle2 size={25} />
              ) : (
                <XCircle size={25} />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900">
              {reviewAction === "approve"
                ? "Approve this application?"
                : "Reject this application?"}
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {reviewAction === "approve"
                ? "The applicant's application will be approved. Doctor applicants will receive a doctor profile."
                : "The application will be marked as rejected. The applicant will need to submit a new application if they want to apply again."}
            </p>

            {reviewAction === "reject" && (
              <div className="mt-5">
                <label
                  htmlFor="application-rejection-reason"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Rejection reason
                </label>
                <textarea
                  id="application-rejection-reason"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Explain why this application is being rejected..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {rejectionReason.length}/1000
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={reviewing}
                onClick={() => {
                  setReviewAction(null);
                  setRejectionReason("");
                }}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  reviewing ||
                  (reviewAction === "reject" &&
                    rejectionReason.trim().length < 5)
                }
                onClick={() => void handleReview()}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  reviewAction === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {reviewing && <Loader2 size={16} className="animate-spin" />}
                Confirm {reviewAction}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
