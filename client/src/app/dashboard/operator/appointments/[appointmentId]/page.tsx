"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  UserRound,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  FileText,
  Pill,
  Stethoscope,
  ClipboardList,
  AlertCircle,
  Save,
  Activity,
} from "lucide-react";

import {
  getOperatorAppointmentDetails,
  updateOperatorAttendance,
  updateOperatorAppointmentProgress,
  createOperatorPrescription,
  createOperatorConsultationNote,
  type OperatorAppointmentDetails,
  type AttendanceStatus,
  type PrescriptionMedicine,
} from "@/lib/api/operator-dashboard";

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function formatDate(value?: string): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string): string {
  if (!value) return "Not available";

  const [hours, minutes] = value.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat("en-BD", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function getPatient(appointment: OperatorAppointmentDetails["appointment"]) {
  return typeof appointment.patientId === "string"
    ? null
    : appointment.patientId;
}

function getSlot(appointment: OperatorAppointmentDetails["appointment"]) {
  return appointment.slotId && typeof appointment.slotId !== "string"
    ? appointment.slotId
    : null;
}

function getClinic(appointment: OperatorAppointmentDetails["appointment"]) {
  return appointment.clinicId && typeof appointment.clinicId !== "string"
    ? appointment.clinicId
    : null;
}

function getStatusStyle(status: string): string {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-blue-50 text-blue-700",
    "in-progress": "bg-violet-50 text-violet-700",
    completed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
    rejected: "bg-red-50 text-red-700",
    "no-show": "bg-slate-100 text-slate-700",
    paid: "bg-emerald-50 text-emerald-700",
    unpaid: "bg-amber-50 text-amber-700",
    pending_payment: "bg-amber-50 text-amber-700",
    failed: "bg-rose-50 text-rose-700",
    refunded: "bg-slate-100 text-slate-700",
  };

  return styles[status] || "bg-slate-100 text-slate-700";
}

function formatLabel(value?: string): string {
  if (!value) return "Not available";

  return value
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatCurrency(amount: number, currency = "BDT"): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/* -------------------------------------------------------------------------- */
/*                         APPOINTMENT DETAILS CONTENT                        */
/* -------------------------------------------------------------------------- */

function OperatorAppointmentDetailsContent() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params.appointmentId;

  const [details, setDetails] = useState<OperatorAppointmentDetails | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [diagnosis, setDiagnosis] = useState("");
  const [medicineName, setMedicineName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [duration, setDuration] = useState("");
  const [instructions, setInstructions] = useState("");
  const [advice, setAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  /* ------------------------------------------------------------------------ */
  /*                               LOAD DETAILS                               */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    let isActive = true;

    async function loadDetails() {
      try {
        const response = await getOperatorAppointmentDetails(appointmentId);

        if (!isActive) return;

        setDetails(response);
        setError("");
      } catch (err) {
        if (!isActive) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load appointment details."
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadDetails();

    return () => {
      isActive = false;
    };
  }, [appointmentId]);

  /* ------------------------------------------------------------------------ */
  /*                              REFRESH DETAILS                             */
  /* ------------------------------------------------------------------------ */

  async function refreshDetails() {
    setActionLoading("refresh");
    setError("");
    setSuccess("");

    try {
      const response = await getOperatorAppointmentDetails(appointmentId);
      setDetails(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh appointment details."
      );
    } finally {
      setActionLoading("");
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                              ATTENDANCE                                  */
  /* ------------------------------------------------------------------------ */

  async function handleAttendance(attendance: AttendanceStatus) {
    setActionLoading("attendance");
    setError("");
    setSuccess("");

    try {
      const result = await updateOperatorAttendance(appointmentId, attendance);

      setDetails((current) =>
        current
          ? {
              ...current,
              attendance: result,
            }
          : current
      );

      setSuccess(`Patient attendance marked as ${attendance}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update attendance."
      );
    } finally {
      setActionLoading("");
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                           CONSULTATION PROGRESS                          */
  /* ------------------------------------------------------------------------ */

  async function handleProgress(status: "in-progress" | "completed") {
    setActionLoading("progress");
    setError("");
    setSuccess("");

    try {
      const updatedAppointment = await updateOperatorAppointmentProgress(
        appointmentId,
        status
      );

      setDetails((current) =>
        current
          ? {
              ...current,
              appointment: updatedAppointment,
            }
          : current
      );

      setSuccess(
        status === "in-progress"
          ? "Consultation started successfully."
          : "Consultation completed successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update consultation status."
      );
    } finally {
      setActionLoading("");
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                               PRESCRIPTION                               */
  /* ------------------------------------------------------------------------ */

  async function handlePrescriptionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !diagnosis.trim() ||
      !medicineName.trim() ||
      !dosage.trim() ||
      !frequency.trim() ||
      !duration.trim()
    ) {
      setError("Please complete all required prescription fields.");
      return;
    }

    const medicine: PrescriptionMedicine = {
      name: medicineName.trim(),
      dosage: dosage.trim(),
      frequency: frequency.trim(),
      duration: duration.trim(),
      instructions: instructions.trim(),
    };

    setActionLoading("prescription");
    setError("");
    setSuccess("");

    try {
      const result = await createOperatorPrescription(appointmentId, {
        diagnosis: diagnosis.trim(),
        medicines: [medicine],
        advice: advice.trim() || undefined,
        followUpDate: followUpDate || undefined,
      });

      setDetails((current) =>
        current
          ? {
              ...current,
              prescriptions: [result, ...current.prescriptions],
            }
          : current
      );

      setDiagnosis("");
      setMedicineName("");
      setDosage("");
      setFrequency("");
      setDuration("");
      setInstructions("");
      setAdvice("");
      setFollowUpDate("");

      setSuccess("Prescription created successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create prescription."
      );
    } finally {
      setActionLoading("");
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                            CONSULTATION NOTES                            */
  /* ------------------------------------------------------------------------ */

  async function handleNoteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!noteTitle.trim() || !noteContent.trim()) {
      setError("Please enter the note title and content.");
      return;
    }

    setActionLoading("note");
    setError("");
    setSuccess("");

    try {
      const result = await createOperatorConsultationNote(appointmentId, {
        title: noteTitle.trim(),
        content: noteContent.trim(),
      });

      setDetails((current) =>
        current
          ? {
              ...current,
              consultationNotes: [result, ...current.consultationNotes],
            }
          : current
      );

      setNoteTitle("");
      setNoteContent("");

      setSuccess("Consultation note saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save consultation note."
      );
    } finally {
      setActionLoading("");
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                                   STATES                                 */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-emerald-600" size={34} />
        <p className="text-sm text-slate-500">Loading appointment details...</p>
      </div>
    );
  }

  if (error && !details) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <AlertCircle size={38} className="mb-4 text-rose-600" />

        <h2 className="text-xl font-bold text-slate-900">
          Unable to load appointment
        </h2>

        <p className="mt-2 text-sm text-slate-500">{error}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!details) return null;

  const appointment = details.appointment;
  const patient = getPatient(appointment);
  const slot = getSlot(appointment);
  const clinic = getClinic(appointment);
  const currentStatus = appointment.status;
  const currentAttendance = details.attendance?.attendance;

  const canStart = currentStatus === "pending" || currentStatus === "confirmed";

  const canComplete = currentStatus === "in-progress";

  const canCreateClinicalRecords =
    currentStatus === "in-progress" || currentStatus === "completed";

  /* ------------------------------------------------------------------------ */
  /*                                    UI                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="min-h-screen bg-slate-50/70 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard/operator/queue"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-700"
            >
              <ArrowLeft size={16} />
              Back to patient queue
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Appointment Details
            </h1>

            <p className="mt-1 break-all text-sm text-slate-500">
              Booking reference:{" "}
              {appointment.bookingReference || appointment._id}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshDetails()}
            disabled={Boolean(actionLoading)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:border-emerald-300 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={actionLoading === "refresh" ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {/* Appointment Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Appointment status
              </p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${getStatusStyle(
                  currentStatus
                )}`}
              >
                {formatLabel(currentStatus)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {canStart && (
                <button
                  type="button"
                  onClick={() => void handleProgress("in-progress")}
                  disabled={Boolean(actionLoading)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {actionLoading === "progress" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Activity size={16} />
                  )}
                  Start consultation
                </button>
              )}

              {canComplete && (
                <button
                  type="button"
                  onClick={() => void handleProgress("completed")}
                  disabled={Boolean(actionLoading)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {actionLoading === "progress" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  Complete consultation
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem
              icon={<CalendarDays size={18} />}
              label="Appointment date"
              value={formatDate(appointment.appointmentDate)}
            />

            <InfoItem
              icon={<Clock3 size={18} />}
              label="Appointment time"
              value={
                slot
                  ? `${formatTime(slot.startTime)} - ${formatTime(
                      slot.endTime
                    )}`
                  : "Not available"
              }
            />

            <InfoItem
              icon={<Stethoscope size={18} />}
              label="Consultation mode"
              value={formatLabel(appointment.consultationMode)}
            />

            <InfoItem
              icon={<Activity size={18} />}
              label="Consultation fee"
              value={formatCurrency(
                appointment.consultationFee,
                appointment.currency || "BDT"
              )}
            />
          </div>
        </section>

        {/* Patient and Payment */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <UserRound size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Patient information
                </h2>
                <p className="text-xs text-slate-500">
                  Patient profile and contact details
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <InfoItem
                icon={<UserRound size={17} />}
                label="Full name"
                value={patient?.name || "Patient information unavailable"}
              />

              <InfoItem
                icon={<Mail size={17} />}
                label="Email address"
                value={patient?.email || "Not available"}
              />

              <InfoItem
                icon={<Phone size={17} />}
                label="Phone number"
                value={patient?.phoneNumber || "Not available"}
              />

              {patient?.bio && (
                <InfoItem
                  icon={<FileText size={17} />}
                  label="Patient bio"
                  value={patient.bio}
                />
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <ClipboardList size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Booking information
                </h2>
                <p className="text-xs text-slate-500">
                  Payment and clinic information
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <InfoItem
                icon={<FileText size={17} />}
                label="Booking reference"
                value={appointment.bookingReference || appointment._id}
              />

              <InfoItem
                icon={<MapPin size={17} />}
                label="Clinic"
                value={clinic?.name || "Not available"}
              />

              <InfoItem
                icon={<Activity size={17} />}
                label="Payment status"
                value={formatLabel(appointment.paymentStatus)}
              />

              <InfoItem
                icon={<CalendarDays size={17} />}
                label="Booking created"
                value={formatDate(appointment.createdAt)}
              />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-medium text-slate-500">
                Payment status
              </p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                  appointment.paymentStatus || "unpaid"
                )}`}
              >
                {formatLabel(appointment.paymentStatus || "unpaid")}
              </span>
            </div>
          </section>
        </div>

        {/* Symptoms and Notes */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-bold text-slate-900">
            Patient symptoms and notes
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Symptoms
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {appointment.symptoms || "No symptoms provided."}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Patient notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {appointment.patientNotes || "No additional notes provided."}
              </p>
            </div>
          </div>
        </section>

        {/* Attendance */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Patient attendance</h2>
              <p className="mt-1 text-sm text-slate-500">
                Record whether the patient attended the appointment.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleAttendance("present")}
                disabled={Boolean(actionLoading)}
                className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${
                  currentAttendance === "present"
                    ? "bg-emerald-700 text-white"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                <CheckCircle2 size={16} />
                Present
              </button>

              <button
                type="button"
                onClick={() => void handleAttendance("absent")}
                disabled={Boolean(actionLoading)}
                className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${
                  currentAttendance === "absent"
                    ? "bg-rose-700 text-white"
                    : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <XCircle size={16} />
                Absent
              </button>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-500">
            Current attendance:{" "}
            <strong className="text-slate-800">
              {currentAttendance
                ? formatLabel(currentAttendance)
                : "Not marked"}
            </strong>
          </p>
        </section>

        {/* Prescription */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <Pill size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Prescription management
              </h2>
              <p className="text-xs text-slate-500">
                Create and review patient prescriptions.
              </p>
            </div>
          </div>

          {!canCreateClinicalRecords ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Start the consultation before creating a prescription.
            </p>
          ) : (
            <form onSubmit={handlePrescriptionSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="diagnosis"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Diagnosis *
                </label>

                <textarea
                  id="diagnosis"
                  value={diagnosis}
                  onChange={(event) => setDiagnosis(event.target.value)}
                  required
                  rows={2}
                  placeholder="Enter diagnosis..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="medicineName"
                  label="Medicine name *"
                  value={medicineName}
                  onChange={setMedicineName}
                  placeholder="Medicine name"
                  required
                />

                <FormField
                  id="dosage"
                  label="Dosage *"
                  value={dosage}
                  onChange={setDosage}
                  placeholder="e.g. 500 mg"
                  required
                />

                <FormField
                  id="frequency"
                  label="Frequency *"
                  value={frequency}
                  onChange={setFrequency}
                  placeholder="e.g. Twice daily"
                  required
                />

                <FormField
                  id="duration"
                  label="Duration *"
                  value={duration}
                  onChange={setDuration}
                  placeholder="e.g. 5 days"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="instructions"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Medicine instructions
                </label>

                <input
                  id="instructions"
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="e.g. Take after meals"
                  className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="advice"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Medical advice
                </label>

                <textarea
                  id="advice"
                  value={advice}
                  onChange={(event) => setAdvice(event.target.value)}
                  rows={3}
                  placeholder="Additional advice for the patient..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <FormField
                id="followUpDate"
                label="Follow-up date"
                type="date"
                value={followUpDate}
                onChange={setFollowUpDate}
              />

              <button
                type="submit"
                disabled={Boolean(actionLoading)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {actionLoading === "prescription" ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                Save prescription
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-slate-900">
              Previous prescriptions ({details.prescriptions.length})
            </h3>

            {details.prescriptions.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No prescriptions have been created yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {details.prescriptions.map((prescription) => (
                  <article
                    key={prescription._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-900">
                        {prescription.diagnosis}
                      </h4>
                      <span className="text-xs text-slate-400">
                        {formatDate(prescription.issuedAt)}
                      </span>
                    </div>

                    <div className="mt-3 space-y-3">
                      {prescription.medicines.map((medicine, index) => (
                        <div
                          key={`${prescription._id}-${index}`}
                          className="rounded-lg bg-slate-50 p-3"
                        >
                          <p className="font-semibold text-slate-800">
                            {medicine.name}
                          </p>
                          <p className="mt-1 text-xs leading-6 text-slate-600">
                            {medicine.dosage} · {medicine.frequency} ·{" "}
                            {medicine.duration}
                          </p>
                          {medicine.instructions && (
                            <p className="mt-1 text-xs text-slate-500">
                              {medicine.instructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {prescription.advice && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                        Advice: {prescription.advice}
                      </p>
                    )}

                    {prescription.followUpDate && (
                      <p className="mt-2 text-xs text-slate-500">
                        Follow-up: {formatDate(prescription.followUpDate)}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Consultation Notes */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <FileText size={21} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">Consultation notes</h2>
              <p className="text-xs text-slate-500">
                Record important clinical observations.
              </p>
            </div>
          </div>

          {!canCreateClinicalRecords ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Start the consultation before creating consultation notes.
            </p>
          ) : (
            <form onSubmit={handleNoteSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="noteTitle"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Note title *
                </label>

                <input
                  id="noteTitle"
                  value={noteTitle}
                  onChange={(event) => setNoteTitle(event.target.value)}
                  required
                  placeholder="Enter note title"
                  className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="noteContent"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Note content *
                </label>

                <textarea
                  id="noteContent"
                  value={noteContent}
                  onChange={(event) => setNoteContent(event.target.value)}
                  required
                  rows={5}
                  placeholder="Write consultation notes..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <button
                type="submit"
                disabled={Boolean(actionLoading)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {actionLoading === "note" ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                Save consultation note
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-slate-900">
              Previous notes ({details.consultationNotes.length})
            </h3>

            {details.consultationNotes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No consultation notes available.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {details.consultationNotes.map((note) => (
                  <article
                    key={note._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-900">
                        {note.title}
                      </h4>
                      <span className="text-xs text-slate-400">
                        {formatDate(note.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {note.content}
                    </p>

                    {note.attachments.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {note.attachments.map((attachment, index) => (
                          <a
                            key={`${note._id}-${index}`}
                            href={attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block break-all text-sm font-medium text-blue-700 underline"
                          >
                            {attachment.fileName}
                          </a>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Clinical records contain sensitive patient information. Only
          authorized healthcare professionals should create or access
          prescriptions and consultation notes. Ensure all clinical entries are
          accurate before saving.
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               INFO COMPONENT                               */
/* -------------------------------------------------------------------------- */

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-slate-400">{icon}</span>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="mt-1 wrap-break-words text-sm font-medium text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               FORM FIELD                                   */
/* -------------------------------------------------------------------------- */

function FormField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              PAGE COMPONENT                                */
/* -------------------------------------------------------------------------- */

export default function OperatorAppointmentDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-emerald-600" size={34} />
          <p className="text-sm text-slate-500">
            Loading appointment details...
          </p>
        </div>
      }
    >
      <OperatorAppointmentDetailsContent />
    </Suspense>
  );
}
