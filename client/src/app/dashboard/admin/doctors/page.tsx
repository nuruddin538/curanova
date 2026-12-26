"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseMedical,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  LoaderCircle,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";

import { toast } from "sonner";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const PAGE_SIZE = 10;

type ApplicationStatus = "pending" | "approved" | "rejected";

type StatusFilter = "all" | ApplicationStatus;

type ReviewAction = "approve" | "reject";

interface PopulatedUser {
  _id?: string;
  authUserId?: string;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
  phoneNumber?: string;
}

interface Department {
  _id: string;
  name: string;
  slug?: string;
}

interface Clinic {
  _id: string;
  name: string;
  slug?: string;
}

interface Qualification {
  degree: string;
  institution: string;
  passingYear?: number;
}

interface VerificationDocument {
  documentType: string;
  documentUrl: string;
  uploadedAt?: string;
}

interface DoctorApplication {
  _id: string;
  userId: PopulatedUser | string;
  requestedRole: "doctor" | "operator";
  professionalTitle: string;
  qualifications: Qualification[];
  licenseNumber?: string;
  licenseCountry?: string;
  experienceYears: number;
  consultationFees?: {
    online?: number;
    inPerson?: number;
  };
  consultationModes?: string[];
  departmentIds?: Department[];
  clinicId?: Clinic | string;
  clinicName?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  clinicRegistrationNumber?: string;
  verificationDocuments?: VerificationDocument[];
  status: ApplicationStatus;
  applicantMessage?: string;
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: Pagination;
}

interface ApplicationListResponse {
  applications: DoctorApplication[];
  pagination?: Pagination;
}

const statusConfig: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending Review",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function getApplicant(application: DoctorApplication): PopulatedUser {
  if (typeof application.userId === "string") {
    return {};
  }

  return application.userId;
}

function formatDate(date?: string): string {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function formatCurrency(amount?: number): string {
  if (typeof amount !== "number") {
    return "Not specified";
  }

  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);
}

/* -------------------------------------------------------------------------- */
/*                              API UTILITIES                                 */
/* -------------------------------------------------------------------------- */

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const result = (await response.json()) as {
    token?: string;
  };

  if (!result.token) {
    throw new Error("Unable to verify your admin session.");
  }

  return result.token;
}

async function authenticatedFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result;
}

async function fetchDoctorApplications(
  page: number,
  status: StatusFilter,
  signal?: AbortSignal
): Promise<ApplicationListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
    requestedRole: "doctor",
  });

  if (status !== "all") {
    params.set("status", status);
  }

  const result = await authenticatedFetch<DoctorApplication[]>(
    `/api/v1/doctor-applications?${params.toString()}`,
    {
      signal,
    }
  );

  return {
    applications: Array.isArray(result.data) ? result.data : [],
    pagination: result.pagination,
  };
}

/* -------------------------------------------------------------------------- */
/*                           MAIN PAGE COMPONENT                              */
/* -------------------------------------------------------------------------- */

export default function AdminDoctorApplicationsPage() {
  const [applications, setApplications] = useState<DoctorApplication[]>([]);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");

  const [searchQuery, setSearchQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedApplication, setSelectedApplication] =
    useState<DoctorApplication | null>(null);

  const [isDetailLoading, setIsDetailLoading] = useState(false);

  const [reviewAction, setReviewAction] = useState<ReviewAction | null>(null);

  const [rejectionReason, setRejectionReason] = useState("");

  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  /* ---------------------------------------------------------------------- */
  /*                          INITIAL DATA FETCH                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    const controller = new AbortController();

    const fetchApplications = async () => {
      try {
        const result = await fetchDoctorApplications(
          pagination.page,
          statusFilter,
          controller.signal
        );

        if (cancelled) return;

        setApplications(result.applications);

        if (result.pagination) {
          setPagination(result.pagination);
        }
      } catch (error) {
        if (cancelled) return;

        toast.error(getErrorMessage(error));
        setApplications([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void fetchApplications();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [pagination.page, statusFilter]);

  /* ---------------------------------------------------------------------- */
  /*                           MANUAL REFRESH                                */
  /* ---------------------------------------------------------------------- */

  const loadApplications = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await fetchDoctorApplications(
          pagination.page,
          statusFilter
        );

        setApplications(result.applications);

        if (result.pagination) {
          setPagination(result.pagination);
        }
      } catch (error) {
        toast.error(getErrorMessage(error));
        setApplications([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [pagination.page, statusFilter]
  );

  /* ---------------------------------------------------------------------- */
  /*                              SEARCH                                     */
  /* ---------------------------------------------------------------------- */

  const filteredApplications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return applications;
    }

    return applications.filter((application) => {
      const applicant = getApplicant(application);

      const searchableValues = [
        applicant.name,
        applicant.email,
        application.professionalTitle,
        application.licenseNumber,
        ...(application.departmentIds || []).map(
          (department) => department.name
        ),
      ];

      return searchableValues
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [applications, searchQuery]);

  /* ---------------------------------------------------------------------- */
  /*                         APPLICATION DETAILS                             */
  /* ---------------------------------------------------------------------- */

  const openApplication = async (applicationId: string) => {
    setIsDetailLoading(true);
    setSelectedApplication(null);
    setReviewAction(null);
    setRejectionReason("");

    try {
      const result = await authenticatedFetch<DoctorApplication>(
        `/api/v1/doctor-applications/${applicationId}`
      );

      setSelectedApplication(result.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDetailLoading(false);
    }
  };

  /* ---------------------------------------------------------------------- */
  /*                         APPLICATION REVIEW                              */
  /* ---------------------------------------------------------------------- */

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedApplication || !reviewAction || isSubmittingReview) {
      return;
    }

    if (reviewAction === "reject" && rejectionReason.trim().length < 5) {
      toast.error("Please provide a rejection reason (at least 5 characters).");
      return;
    }

    setIsSubmittingReview(true);

    try {
      await authenticatedFetch<unknown>(
        `/api/v1/doctor-applications/${selectedApplication._id}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: reviewAction,
            ...(reviewAction === "reject"
              ? {
                  rejectionReason: rejectionReason.trim(),
                }
              : {}),
          }),
        }
      );

      toast.success(
        reviewAction === "approve"
          ? "Doctor application approved successfully."
          : "Doctor application rejected successfully."
      );

      setSelectedApplication(null);
      setReviewAction(null);
      setRejectionReason("");

      await loadApplications(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmittingReview(false);
    }
  };

  /* ---------------------------------------------------------------------- */
  /*                              FILTERS                                    */
  /* ---------------------------------------------------------------------- */

  const changeStatusFilter = (status: StatusFilter) => {
    setStatusFilter(status);
    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  };

  const changePage = (page: number) => {
    setPagination((current) => ({
      ...current,
      page,
    }));
  };

  const pendingCount = applications.filter(
    (application) => application.status === "pending"
  ).length;

  /* ---------------------------------------------------------------------- */
  /*                                  UI                                     */
  /* ---------------------------------------------------------------------- */

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Administration
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Doctor Applications
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review professional credentials, verify submitted documents, and
            manage doctor application requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadApplications(true)}
          disabled={isLoading || isRefreshing}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={<Clock3 className="h-5 w-5" />}
          label="Pending on this page"
          value={String(pendingCount)}
          color="amber"
        />

        <SummaryCard
          icon={<Stethoscope className="h-5 w-5" />}
          label="Applications found"
          value={String(pagination.total)}
          color="emerald"
        />

        <SummaryCard
          icon={<BadgeCheck className="h-5 w-5" />}
          label="Current page"
          value={`${pagination.page} / ${Math.max(pagination.totalPages, 1)}`}
          color="blue"
        />
      </div>

      {/* Main content */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Application requests
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Review and manage submitted doctor applications.
              </p>
            </div>

            <div className="relative w-full xl:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search name, email, specialty..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {/* Status filters */}
          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                ["pending", "Pending"],
                ["approved", "Approved"],
                ["rejected", "Rejected"],
                ["all", "All applications"],
              ] as [StatusFilter, string][]
            ).map(([status, label]) => (
              <button
                key={status}
                type="button"
                onClick={() => changeStatusFilter(status)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  statusFilter === status
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Application list */}
        {isLoading ? (
          <div className="flex min-h-72 items-center justify-center">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
              Loading applications...
            </div>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileText className="h-7 w-7" />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              No applications found
            </h3>

            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {searchQuery
                ? "Try another search term."
                : "There are no applications in this category right now."}
            </p>

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-4 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {filteredApplications.map((application) => {
                const applicant = getApplicant(application);
                const status = statusConfig[application.status];

                return (
                  <article
                    key={application._id}
                    className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <Stethoscope className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-slate-900">
                            {applicant.name || "Unnamed applicant"}
                          </h3>

                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-sm text-slate-600">
                          {application.professionalTitle || "Doctor applicant"}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          {applicant.email && (
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5" />
                              {applicant.email}
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1.5">
                            <BriefcaseMedical className="h-3.5 w-3.5" />
                            {application.experienceYears} years experience
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5" />
                            Submitted {formatDate(application.createdAt)}
                          </span>
                        </div>

                        {application.departmentIds &&
                          application.departmentIds.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {application.departmentIds
                                .slice(0, 3)
                                .map((department) => (
                                  <span
                                    key={department._id}
                                    className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600"
                                  >
                                    {department.name}
                                  </span>
                                ))}
                            </div>
                          )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 lg:pl-4">
                      <button
                        type="button"
                        onClick={() => void openApplication(application._id)}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:flex-none"
                      >
                        <FileText className="h-4 w-4" />
                        Review
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-slate-500">
                Showing page {pagination.page} of{" "}
                {Math.max(pagination.totalPages, 1)} · {pagination.total}{" "}
                applications
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => changePage(pagination.page - 1)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    pagination.page >= Math.max(pagination.totalPages, 1)
                  }
                  onClick={() => changePage(pagination.page + 1)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Detail loading */}
      {isDetailLoading && (
        <Modal onClose={() => setIsDetailLoading(false)}>
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
            Loading application details...
          </div>
        </Modal>
      )}

      {/* Application detail modal */}
      {selectedApplication && (
        <Modal onClose={() => setSelectedApplication(null)}>
          <ApplicationDetails
            application={selectedApplication}
            reviewAction={reviewAction}
            rejectionReason={rejectionReason}
            isSubmittingReview={isSubmittingReview}
            onClose={() => setSelectedApplication(null)}
            onChooseAction={setReviewAction}
            onRejectionReasonChange={setRejectionReason}
            onSubmitReview={submitReview}
          />
        </Modal>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              SUMMARY CARD                                  */
/* -------------------------------------------------------------------------- */

function SummaryCard({
  icon,
  label,
  value,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  color: "amber" | "emerald" | "blue";
}) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>

          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  MODAL                                     */
/* -------------------------------------------------------------------------- */

function Modal({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {children}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         APPLICATION DETAILS                                */
/* -------------------------------------------------------------------------- */

function ApplicationDetails({
  application,
  reviewAction,
  rejectionReason,
  isSubmittingReview,
  onClose,
  onChooseAction,
  onRejectionReasonChange,
  onSubmitReview,
}: {
  application: DoctorApplication;
  reviewAction: ReviewAction | null;
  rejectionReason: string;
  isSubmittingReview: boolean;
  onClose: () => void;
  onChooseAction: (action: ReviewAction | null) => void;
  onRejectionReasonChange: (value: string) => void;
  onSubmitReview: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const applicant = getApplicant(application);
  const isPending = application.status === "pending";

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Application details
            </h2>

            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                statusConfig[application.status].className
              }`}
            >
              {statusConfig[application.status].label}
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Submitted on {formatDate(application.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close application details"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="max-h-[65vh] space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
        {/* Applicant */}
        <section>
          <SectionHeading
            icon={<Stethoscope className="h-4 w-4" />}
            title="Applicant information"
          />

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem label="Full name" value={applicant.name} />

            <DetailItem label="Email address" value={applicant.email} />

            <DetailItem label="Phone number" value={applicant.phoneNumber} />

            <DetailItem
              label="Professional title"
              value={application.professionalTitle}
            />
          </div>
        </section>

        {/* Professional credentials */}
        <section>
          <SectionHeading
            icon={<BriefcaseMedical className="h-4 w-4" />}
            title="Professional credentials"
          />

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem
              label="License number"
              value={application.licenseNumber}
            />

            <DetailItem
              label="License country"
              value={application.licenseCountry}
            />

            <DetailItem
              label="Experience"
              value={`${application.experienceYears} years`}
            />

            <DetailItem
              label="Consultation modes"
              value={application.consultationModes?.join(", ")}
            />
          </div>
        </section>

        {/* Qualifications */}
        <section>
          <SectionHeading
            icon={<BadgeCheck className="h-4 w-4" />}
            title="Qualifications"
          />

          {application.qualifications?.length ? (
            <div className="mt-3 space-y-2">
              {application.qualifications.map((qualification, index) => (
                <div
                  key={`${qualification.degree}-${index}`}
                  className="rounded-xl border border-slate-200 p-3"
                >
                  <p className="text-sm font-semibold text-slate-800">
                    {qualification.degree}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {qualification.institution}
                  </p>

                  {qualification.passingYear && (
                    <p className="mt-1 text-xs text-slate-500">
                      Passing year: {qualification.passingYear}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyText>No qualifications provided.</EmptyText>
          )}
        </section>

        {/* Departments and fees */}
        <section>
          <SectionHeading
            icon={<Stethoscope className="h-4 w-4" />}
            title="Specialties and consultation fees"
          />

          <div className="mt-3 space-y-3">
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500">
                Departments
              </p>

              <div className="flex flex-wrap gap-2">
                {application.departmentIds?.length ? (
                  application.departmentIds.map((department) => (
                    <span
                      key={department._id}
                      className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                    >
                      {department.name}
                    </span>
                  ))
                ) : (
                  <EmptyText>No departments selected.</EmptyText>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                label="Online consultation"
                value={formatCurrency(application.consultationFees?.online)}
              />

              <DetailItem
                label="In-person consultation"
                value={formatCurrency(application.consultationFees?.inPerson)}
              />
            </div>
          </div>
        </section>

        {/* Clinic */}
        {(application.clinicName ||
          application.clinicAddress ||
          application.clinicPhone ||
          application.clinicRegistrationNumber) && (
          <section>
            <SectionHeading
              icon={<MapPin className="h-4 w-4" />}
              title="Clinic information"
            />

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem label="Clinic name" value={application.clinicName} />

              <DetailItem
                label="Registration number"
                value={application.clinicRegistrationNumber}
              />

              <DetailItem
                label="Clinic address"
                value={application.clinicAddress}
              />

              <DetailItem
                label="Clinic phone"
                value={application.clinicPhone}
              />
            </div>
          </section>
        )}

        {/* Verification documents */}
        <section>
          <SectionHeading
            icon={<FileText className="h-4 w-4" />}
            title="Verification documents"
          />

          {application.verificationDocuments?.length ? (
            <div className="mt-3 space-y-2">
              {application.verificationDocuments.map((document, index) => (
                <div
                  key={`${document.documentUrl}-${index}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <FileText className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold capitalize text-slate-800">
                        {document.documentType.replace(/[-_]/g, " ")}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Uploaded {formatDate(document.uploadedAt)}
                      </p>
                    </div>
                  </div>

                  <a
                    href={document.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    View document
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              No verification documents were submitted.
            </div>
          )}
        </section>

        {/* Applicant message */}
        {application.applicantMessage && (
          <section>
            <SectionHeading
              icon={<FileText className="h-4 w-4" />}
              title="Applicant message"
            />

            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              {application.applicantMessage}
            </p>
          </section>
        )}

        {/* Previous review */}
        {!isPending && (
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Review information
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Reviewed on {formatDate(application.reviewedAt)}
            </p>

            {application.rejectionReason && (
              <p className="mt-3 text-sm text-rose-700">
                <span className="font-semibold">Rejection reason: </span>
                {application.rejectionReason}
              </p>
            )}
          </section>
        )}
      </div>

      {/* Review actions */}
      {isPending && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
          {!reviewAction ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => onChooseAction("reject")}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
                Reject application
              </button>

              <button
                type="button"
                onClick={() => onChooseAction("approve")}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve application
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmitReview} className="space-y-3">
              {reviewAction === "approve" ? (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  Approving this application will activate the doctor
                  application workflow and update the applicant&apos;s role
                  through the existing backend review endpoint.
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="rejectionReason"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Rejection reason
                  </label>

                  <textarea
                    id="rejectionReason"
                    value={rejectionReason}
                    onChange={(event) =>
                      onRejectionReasonChange(event.target.value)
                    }
                    rows={3}
                    minLength={5}
                    required
                    placeholder="Explain why this application is being rejected..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                  />
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isSubmittingReview}
                  onClick={() => {
                    onChooseAction(null);
                    onRejectionReasonChange("");
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Back
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    reviewAction === "approve"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {isSubmittingReview ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : reviewAction === "approve" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}

                  {isSubmittingReview
                    ? "Submitting..."
                    : reviewAction === "approve"
                    ? "Confirm approval"
                    : "Confirm rejection"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                             SHARED COMPONENTS                              */
/* -------------------------------------------------------------------------- */

function SectionHeading({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
      <span className="text-emerald-700">{icon}</span>
      {title}
    </h3>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-slate-700">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function EmptyText({ children }: { children: ReactNode }) {
  return <p className="text-sm text-slate-400">{children}</p>;
}
