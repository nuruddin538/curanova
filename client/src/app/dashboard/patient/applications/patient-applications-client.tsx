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
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import {
  getApplicationClinics,
  getApplicationDepartments,
  getMyApplications,
  submitRoleApplication,
  type ApplicationRole,
  type ClinicOption,
  type DepartmentOption,
  type PatientApplication,
} from "@/lib/api/patient-applications";

type DocumentEntry = { documentType: string; documentUrl: string };
type QualificationEntry = {
  degree: string;
  institution: string;
  passingYear: string;
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";
const labelClass = "mb-1.5 block text-sm font-semibold text-slate-700";

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint ? (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

function StatusBadge({ status }: { status: PatientApplication["status"] }) {
  const config = {
    pending: {
      label: "Under review",
      icon: Clock3,
      cls: "bg-amber-50 text-amber-700",
    },
    approved: {
      label: "Approved",
      icon: CheckCircle2,
      cls: "bg-emerald-50 text-emerald-700",
    },
    rejected: {
      label: "Rejected",
      icon: XCircle,
      cls: "bg-rose-50 text-rose-700",
    },
  }[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${config.cls}`}
    >
      <Icon size={14} />
      {config.label}
    </span>
  );
}

export default function PatientApplicationsClient() {
  const [applications, setApplications] = useState<PatientApplication[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [role, setRole] = useState<ApplicationRole>("doctor");
  const [clinicChoice, setClinicChoice] = useState("existing");
  const [clinicSearch, setClinicSearch] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [professionalTitle, setProfessionalTitle] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [qualifications, setQualifications] = useState<QualificationEntry[]>([
    { degree: "", institution: "", passingYear: "" },
  ]);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseCountry, setLicenseCountry] = useState("Bangladesh");
  const [experienceYears, setExperienceYears] = useState("0");
  const [onlineFee, setOnlineFee] = useState("0");
  const [inPersonFee, setInPersonFee] = useState("0");
  const [modes, setModes] = useState<string[]>(["online"]);
  const [departmentIds, setDepartmentIds] = useState<string[]>([]);
  const [clinicName, setClinicName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [clinicRegistrationNumber, setClinicRegistrationNumber] = useState("");
  const [documents, setDocuments] = useState<DocumentEntry[]>([
    { documentType: "", documentUrl: "" },
  ]);
  const [applicantMessage, setApplicantMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const pendingApplication = useMemo(
    () => applications.find((item) => item.status === "pending"),
    [applications]
  );

  const loadData = useCallback(async () => {
    try {
      const [mine, departmentResult, clinicResult] = await Promise.all([
        getMyApplications(),
        getApplicationDepartments(),
        getApplicationClinics(),
      ]);

      setApplications(mine.data);
      setDepartments(departmentResult.data);
      setClinics(clinicResult.data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load application information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchInitialData = async () => {
      try {
        const [mine, departmentResult, clinicResult] = await Promise.all([
          getMyApplications(),
          getApplicationDepartments(),
          getApplicationClinics(),
        ]);

        if (!active) return;

        setApplications(mine.data);
        setDepartments(departmentResult.data);
        setClinics(clinicResult.data);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load application information."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchInitialData();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      getApplicationClinics(clinicSearch)
        .then((result) => {
          if (active) setClinics(result.data);
        })
        .catch(() => undefined);
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [clinicSearch]);

  function updateDocument(
    index: number,
    field: keyof DocumentEntry,
    value: string
  ) {
    setDocuments((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function toggleMode(value: string) {
    setModes((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  function toggleDepartment(id: string) {
    setDepartmentIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (pendingApplication) {
      setError(
        "You already have a pending application. Wait until it is reviewed."
      );
      return;
    }
    const validDocuments = documents.filter(
      (item) => item.documentType.trim() && item.documentUrl.trim()
    );
    if (!validDocuments.length) {
      setError(
        "Add at least one verification document with a valid document URL."
      );
      return;
    }
    if (
      validDocuments.some((item) => !/^https?:\/\//i.test(item.documentUrl))
    ) {
      setError("Each document link must start with http:// or https://.");
      return;
    }

    let payload: Record<string, unknown>;
    if (role === "doctor") {
      const validQualifications = qualifications.filter(
        (item) => item.degree.trim() && item.institution.trim()
      );
      if (
        !professionalTitle.trim() ||
        !licenseNumber.trim() ||
        !validQualifications.length ||
        !departmentIds.length ||
        !modes.length
      ) {
        setError(
          "Complete the professional details, add a qualification, select a department and consultation mode."
        );
        return;
      }
      payload = {
        requestedRole: "doctor",
        professionalTitle: professionalTitle.trim(),
        ...(profileImageUrl.trim()
          ? { profileImageUrl: profileImageUrl.trim() }
          : {}),
        qualifications: validQualifications.map((item) => ({
          degree: item.degree.trim(),
          institution: item.institution.trim(),
          ...(item.passingYear
            ? { passingYear: Number(item.passingYear) }
            : {}),
        })),
        licenseNumber: licenseNumber.trim(),
        licenseCountry: licenseCountry.trim(),
        experienceYears: Number(experienceYears),
        consultationFees: {
          online: Number(onlineFee),
          inPerson: Number(inPersonFee),
        },
        consultationModes: modes,
        departmentIds,
        verificationDocuments: validDocuments.map((item) => ({
          documentType: item.documentType.trim(),
          documentUrl: item.documentUrl.trim(),
        })),
        ...(applicantMessage.trim()
          ? { applicantMessage: applicantMessage.trim() }
          : {}),
      };
    } else {
      if (clinicChoice === "existing" && !clinicId) {
        setError("Select an approved clinic.");
        return;
      }
      if (
        clinicChoice === "new" &&
        (!clinicName.trim() || !clinicAddress.trim() || !clinicPhone.trim())
      ) {
        setError("Provide the new clinic name, full address and phone number.");
        return;
      }
      payload = {
        requestedRole: "operator",
        ...(clinicChoice === "existing"
          ? { clinicId }
          : {
              clinicName: clinicName.trim(),
              clinicAddress: clinicAddress.trim(),
              clinicPhone: clinicPhone.trim(),
              ...(clinicRegistrationNumber.trim()
                ? { clinicRegistrationNumber: clinicRegistrationNumber.trim() }
                : {}),
            }),
        verificationDocuments: validDocuments.map((item) => ({
          documentType: item.documentType.trim(),
          documentUrl: item.documentUrl.trim(),
        })),
        ...(applicantMessage.trim()
          ? { applicantMessage: applicantMessage.trim() }
          : {}),
      };
    }

    setSubmitting(true);
    try {
      const result = await submitRoleApplication(payload);
      setSuccess(result.message || "Your application has been submitted.");
      setApplications((current) => [result.data, ...current]);
      setApplicantMessage("");
      setDocuments([{ documentType: "", documentUrl: "" }]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Application submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
          <Loader2 className="animate-spin" />
          Loading your applications...
        </div>
      </main>
    );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-teal-700">
            CuraNova opportunities
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">
            Apply for a professional role
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Submit your credentials to become a verified Doctor or manage a
            registered Clinic as an Operator. Your account role changes only
            after Admin approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError("");
            void loadData();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 shrink-0" size={18} />
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="mb-5 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
          {success}
        </div>
      )}

      {pendingApplication && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <Clock3 size={18} />
            An application is already under review
          </div>
          <p className="mt-1 text-sm text-amber-800">
            You submitted a {pendingApplication.requestedRole} application on{" "}
            {new Date(pendingApplication.createdAt).toLocaleDateString()}. You
            can submit another application after this one is reviewed.
          </p>
        </div>
      )}

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!!pendingApplication || submitting}
              onClick={() => setRole("doctor")}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                role === "doctor"
                  ? "border-teal-500 bg-teal-50 ring-2 ring-teal-500/10"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-teal-700">
                <Stethoscope size={21} />
              </span>
              <span>
                <strong className="block text-sm text-slate-900">Doctor</strong>
                <span className="text-xs text-slate-500">
                  Medical professional
                </span>
              </span>
            </button>
            <button
              type="button"
              disabled={!!pendingApplication || submitting}
              onClick={() => setRole("operator")}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                role === "operator"
                  ? "border-teal-500 bg-teal-50 ring-2 ring-teal-500/10"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-teal-700">
                <Building2 size={21} />
              </span>
              <span>
                <strong className="block text-sm text-slate-900">
                  Operator
                </strong>
                <span className="text-xs text-slate-500">Clinic manager</span>
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {role === "doctor" ? (
              <>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Professional information
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Enter the details that Admin will use to verify your medical
                    credentials.
                  </p>
                </div>
                <Field label="Professional title">
                  <input
                    className={inputClass}
                    value={professionalTitle}
                    onChange={(e) => setProfessionalTitle(e.target.value)}
                    placeholder="e.g. MBBS, MD (Cardiology)"
                    required
                    maxLength={120}
                  />
                </Field>
                <Field label="Doctor profile image URL (optional)">
                  <input
                    className={inputClass}
                    type="url"
                    value={profileImageUrl}
                    onChange={(e) => setProfileImageUrl(e.target.value)}
                    placeholder="https://example.com/doctor-photo.jpg"
                    maxLength={2048}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    This image will appear on the public doctor profile after
                    Admin approves the application.
                  </p>
                </Field>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={labelClass}>Qualifications</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQualifications((items) => [
                          ...items,
                          { degree: "", institution: "", passingYear: "" },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700"
                    >
                      <Plus size={14} />
                      Add qualification
                    </button>
                  </div>
                  <div className="space-y-3">
                    {qualifications.map((item, index) => (
                      <div
                        key={index}
                        className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_120px_auto]"
                      >
                        <input
                          aria-label="Degree"
                          className={inputClass}
                          value={item.degree}
                          onChange={(e) =>
                            setQualifications((items) =>
                              items.map((q, i) =>
                                i === index
                                  ? { ...q, degree: e.target.value }
                                  : q
                              )
                            )
                          }
                          placeholder="Degree"
                        />
                        <input
                          aria-label="Institution"
                          className={inputClass}
                          value={item.institution}
                          onChange={(e) =>
                            setQualifications((items) =>
                              items.map((q, i) =>
                                i === index
                                  ? { ...q, institution: e.target.value }
                                  : q
                              )
                            )
                          }
                          placeholder="Institution"
                        />
                        <input
                          aria-label="Passing year"
                          className={inputClass}
                          type="number"
                          min="1950"
                          max="2100"
                          value={item.passingYear}
                          onChange={(e) =>
                            setQualifications((items) =>
                              items.map((q, i) =>
                                i === index
                                  ? { ...q, passingYear: e.target.value }
                                  : q
                              )
                            )
                          }
                          placeholder="Year"
                        />
                        {qualifications.length > 1 && (
                          <button
                            type="button"
                            aria-label="Remove qualification"
                            onClick={() =>
                              setQualifications((items) =>
                                items.filter((_, i) => i !== index)
                              )
                            }
                            className="rounded-lg px-2 text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle size={18} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Medical license number">
                    <input
                      className={inputClass}
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      required
                      placeholder="Enter registration/license number"
                    />
                  </Field>
                  <Field label="License issuing country">
                    <input
                      className={inputClass}
                      value={licenseCountry}
                      onChange={(e) => setLicenseCountry(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Years of experience">
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      max="80"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      required
                    />
                  </Field>
                </div>
                <div>
                  <span className={labelClass}>Medical departments</span>
                  <p className="mb-2 text-xs text-slate-500">
                    Choose all departments in which you are qualified to
                    practice.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {departments.map((department) => (
                      <label
                        key={department.id}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={departmentIds.includes(department.id)}
                          onChange={() => toggleDepartment(department.id)}
                          className="size-4 accent-teal-700"
                        />
                        {department.name}
                      </label>
                    ))}
                  </div>
                  {departments.length === 0 && (
                    <p className="text-sm text-amber-700">
                      No active departments are currently available.
                    </p>
                  )}
                </div>
                <div>
                  <span className={labelClass}>Consultation modes</span>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {[
                      { value: "online", label: "Online consultation" },
                      { value: "in-person", label: "In-person consultation" },
                    ].map((mode) => (
                      <label
                        key={mode.value}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={modes.includes(mode.value)}
                          onChange={() => toggleMode(mode.value)}
                          className="accent-teal-700"
                        />
                        {mode.label}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Online consultation fee (BDT)">
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      step="0.01"
                      value={onlineFee}
                      onChange={(e) => setOnlineFee(e.target.value)}
                    />
                  </Field>
                  <Field label="In-person consultation fee (BDT)">
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      step="0.01"
                      value={inPersonFee}
                      onChange={(e) => setInPersonFee(e.target.value)}
                    />
                  </Field>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Clinic management details
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose an existing approved clinic or submit details for a
                    new clinic. Admin approval will link your Operator account
                    to that clinic.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="clinicChoice"
                      checked={clinicChoice === "existing"}
                      onChange={() => setClinicChoice("existing")}
                      className="accent-teal-700"
                    />
                    Existing approved clinic
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="clinicChoice"
                      checked={clinicChoice === "new"}
                      onChange={() => setClinicChoice("new")}
                      className="accent-teal-700"
                    />
                    Register a new clinic
                  </label>
                </div>
                {clinicChoice === "existing" ? (
                  <div className="space-y-3">
                    <Field label="Search clinics">
                      <input
                        className={inputClass}
                        value={clinicSearch}
                        onChange={(e) => setClinicSearch(e.target.value)}
                        placeholder="Search by clinic name"
                      />
                    </Field>
                    <Field label="Select clinic">
                      <select
                        className={inputClass}
                        value={clinicId}
                        onChange={(e) => setClinicId(e.target.value)}
                        required
                      >
                        <option value="">Choose an approved clinic</option>
                        {clinics.map((clinic) => (
                          <option key={clinic.id} value={clinic.id}>
                            {clinic.name} — {clinic.address}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {clinics.length === 0 && (
                      <p className="text-xs text-slate-500">
                        No approved clinics matched. You can submit a new clinic
                        instead.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Clinic name">
                      <input
                        className={inputClass}
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                        required
                        placeholder="Clinic / hospital name"
                      />
                    </Field>
                    <Field label="Contact phone">
                      <input
                        className={inputClass}
                        value={clinicPhone}
                        onChange={(e) => setClinicPhone(e.target.value)}
                        required
                        type="tel"
                        placeholder="+880..."
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field
                        label="Full clinic address"
                        hint="Include street, area, city and district, separated by commas."
                      >
                        <textarea
                          className={inputClass}
                          rows={3}
                          value={clinicAddress}
                          onChange={(e) => setClinicAddress(e.target.value)}
                          required
                          placeholder="Street, Area, City, District"
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Clinic registration number (optional)">
                        <input
                          className={inputClass}
                          value={clinicRegistrationNumber}
                          onChange={(e) =>
                            setClinicRegistrationNumber(e.target.value)
                          }
                        />
                      </Field>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="border-t border-slate-100 pt-5">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Verification documents
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Add secure, shareable links to your certificates and
                    supporting documents (PDF/image links).
                  </p>
                </div>
                <FileText className="text-teal-700" />
              </div>
              <div className="space-y-3">
                {documents.map((document, index) => (
                  <div
                    key={index}
                    className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[180px_1fr_auto]"
                  >
                    <input
                      className={inputClass}
                      value={document.documentType}
                      onChange={(e) =>
                        updateDocument(index, "documentType", e.target.value)
                      }
                      placeholder="Document type"
                      aria-label="Document type"
                    />
                    <input
                      className={inputClass}
                      type="url"
                      value={document.documentUrl}
                      onChange={(e) =>
                        updateDocument(index, "documentUrl", e.target.value)
                      }
                      placeholder="https://... document link"
                      aria-label="Document URL"
                    />
                    {documents.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove document"
                        onClick={() =>
                          setDocuments((items) =>
                            items.filter((_, i) => i !== index)
                          )
                        }
                        className="rounded-lg px-2 text-rose-600 hover:bg-rose-50"
                      >
                        <XCircle size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setDocuments((items) => [
                    ...items,
                    { documentType: "", documentUrl: "" },
                  ])
                }
                disabled={documents.length >= 10}
                className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-teal-700 disabled:opacity-40"
              >
                <Plus size={15} />
                Add another document
              </button>
            </div>
            <Field label="Message to Admin (optional)">
              <textarea
                className={inputClass}
                rows={3}
                maxLength={2000}
                value={applicantMessage}
                onChange={(e) => setApplicantMessage(e.target.value)}
                placeholder="Add any additional information that may help with verification."
              />
            </Field>
            <div className="rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">
              <ShieldCheck className="mb-1 inline text-teal-700" size={15} />{" "}
              Your application and documents will be reviewed by CuraNova Admin.
              Do not submit another application while one is pending. Your
              current Patient access remains available during review.
            </div>
            <button
              type="submit"
              disabled={submitting || !!pendingApplication}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-700/15 transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit {role === "doctor" ? "Doctor" : "Operator"} application{" "}
                  <ArrowUpRight size={17} />
                </>
              )}
            </button>
          </form>
        </section>

        <aside className="space-y-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-extrabold text-slate-900">My applications</h2>
            <p className="mt-1 text-xs text-slate-500">
              Track your submitted role applications.
            </p>
            <div className="mt-4 space-y-3">
              {applications.length ? (
                applications.map((application) => (
                  <article
                    key={application._id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold capitalize text-slate-900">
                        {application.requestedRole} application
                      </span>
                      <StatusBadge status={application.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Submitted{" "}
                      {new Date(application.createdAt).toLocaleDateString()}
                    </p>
                    {application.clinicName && (
                      <p className="mt-2 text-xs text-slate-700">
                        Clinic: {application.clinicName}
                      </p>
                    )}
                    {application.status === "rejected" &&
                      application.rejectionReason && (
                        <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs leading-5 text-rose-700">
                          Reason: {application.rejectionReason}
                        </p>
                      )}
                    {application.status === "approved" && (
                      <p className="mt-2 text-xs text-emerald-700">
                        Your account role has been upgraded.
                      </p>
                    )}
                  </article>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center">
                  <FileText className="mx-auto text-slate-300" size={28} />
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    No applications yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Your submitted applications will appear here.
                  </p>
                </div>
              )}
            </div>
          </section>
          <section className="rounded-3xl bg-linear-to-br from-teal-800 to-cyan-900 p-5 text-white">
            <ShieldCheck size={24} />
            <h3 className="mt-3 font-extrabold">Verified professionals</h3>
            <p className="mt-2 text-sm leading-6 text-teal-50/90">
              CuraNova reviews professional credentials and clinic information
              before granting elevated access. Approval is handled by Admin
              only.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
