"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ConsultationAttachments from "@/components/dashboard/operator/consultation-attachments";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquareText,
  Pill,
  Plus,
  RefreshCw,
  Save,
  Stethoscope,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createOperatorPrescription,
  getOperatorAppointmentDetails,
  updateOperatorAppointmentProgress,
  updateOperatorAttendance,
  type AttendanceStatus,
  type CreatePrescriptionPayload,
  type OperatorAppointment,
  type OperatorAppointmentDetails,
  type PrescriptionMedicine,
} from "@/lib/api/operator-dashboard";

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string) {
  if (!value) return "Not available";

  const [hours, minutes] = value.split(":").map(Number);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getStatusStyle(status?: string) {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "confirmed":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "in-progress":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "cancelled":
    case "rejected":
    case "no-show":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function getPatient(appointment: OperatorAppointment) {
  return typeof appointment.patientId === "string"
    ? null
    : appointment.patientId;
}

function getClinicName(appointment: OperatorAppointment) {
  if (!appointment.clinicId || typeof appointment.clinicId === "string") {
    return "Not specified";
  }

  return appointment.clinicId.name;
}

function getSlot(appointment: OperatorAppointment) {
  return appointment.slotId && typeof appointment.slotId !== "string"
    ? appointment.slotId
    : null;
}

/* -------------------------------------------------------------------------- */
/*                         APPOINTMENT DETAILS CONTENT                       */
/* -------------------------------------------------------------------------- */

function OperatorAppointmentDetailsContent() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params.appointmentId;

  const [details, setDetails] = useState<OperatorAppointmentDetails | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  const [attendanceLoading, setAttendanceLoading] =
    useState<AttendanceStatus | null>(null);

  const [progressLoading, setProgressLoading] = useState(false);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);

  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([
    {
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    },
  ]);

  /* ------------------------------------------------------------------------ */
  /*                               DATA LOADING                               */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    let cancelled = false;

    getOperatorAppointmentDetails(appointmentId)
      .then((result) => {
        if (cancelled) return;

        setDetails(result);
        setPageError("");
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        setPageError(
          error instanceof Error
            ? error.message
            : "Unable to load appointment details."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [appointmentId]);

  async function refreshDetails() {
    setRefreshing(true);

    try {
      const result = await getOperatorAppointmentDetails(appointmentId);

      setDetails(result);
      setPageError("");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to refresh appointment details."
      );
    } finally {
      setRefreshing(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                            ATTENDANCE UPDATE                             */
  /* ------------------------------------------------------------------------ */

  async function handleAttendance(status: AttendanceStatus) {
    setAttendanceLoading(status);

    try {
      await updateOperatorAttendance(appointmentId, status);
      await refreshDetails();

      toast.success(
        status === "present"
          ? "Patient marked as present."
          : "Patient marked as absent."
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update attendance."
      );
    } finally {
      setAttendanceLoading(null);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                            PROGRESS UPDATE                               */
  /* ------------------------------------------------------------------------ */

  async function handleProgress(status: "in-progress" | "completed") {
    setProgressLoading(true);

    try {
      await updateOperatorAppointmentProgress(appointmentId, status);
      await refreshDetails();

      toast.success(
        status === "completed"
          ? "Consultation completed successfully."
          : "Consultation started successfully."
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update consultation progress."
      );
    } finally {
      setProgressLoading(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                          MEDICINE MANAGEMENT                            */
  /* ------------------------------------------------------------------------ */

  function updateMedicine(
    index: number,
    field: keyof PrescriptionMedicine,
    value: string
  ) {
    setMedicines((previous) =>
      previous.map((medicine, medicineIndex) =>
        medicineIndex === index ? { ...medicine, [field]: value } : medicine
      )
    );
  }

  function addMedicine() {
    setMedicines((previous) => [
      ...previous,
      {
        name: "",
        dosage: "",
        frequency: "",
        duration: "",
        instructions: "",
      },
    ]);
  }

  function removeMedicine(index: number) {
    setMedicines((previous) =>
      previous.filter((_, medicineIndex) => medicineIndex !== index)
    );
  }

  /* ------------------------------------------------------------------------ */
  /*                           CREATE PRESCRIPTION                            */
  /* ------------------------------------------------------------------------ */

  async function handlePrescriptionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!diagnosis.trim()) {
      toast.error("Please enter the diagnosis.");
      return;
    }

    if (
      medicines.some(
        (medicine) =>
          !medicine.name.trim() ||
          !medicine.dosage.trim() ||
          !medicine.frequency.trim() ||
          !medicine.duration.trim()
      )
    ) {
      toast.error("Please complete all required medicine fields.");
      return;
    }

    const payload: CreatePrescriptionPayload = {
      diagnosis: diagnosis.trim(),
      medicines: medicines.map((medicine) => ({
        ...medicine,
        name: medicine.name.trim(),
        dosage: medicine.dosage.trim(),
        frequency: medicine.frequency.trim(),
        duration: medicine.duration.trim(),
        instructions: medicine.instructions?.trim() || "",
      })),
      advice: advice.trim() || undefined,
      followUpDate: followUpDate || undefined,
    };

    setPrescriptionLoading(true);

    try {
      await createOperatorPrescription(appointmentId, payload);
      await refreshDetails();

      setDiagnosis("");
      setAdvice("");
      setFollowUpDate("");

      setMedicines([
        {
          name: "",
          dosage: "",
          frequency: "",
          duration: "",
          instructions: "",
        },
      ]);

      toast.success("Prescription saved successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save prescription."
      );
    } finally {
      setPrescriptionLoading(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*                              LOADING STATE                               */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-9 w-9 animate-spin text-emerald-700" />
          <p className="text-sm text-slate-500">
            Loading appointment details...
          </p>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*                               ERROR STATE                                */
  /* ------------------------------------------------------------------------ */

  if (pageError || !details) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4">
        <div className="w-full rounded-3xl border border-rose-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Activity className="h-7 w-7" />
          </div>

          <h2 className="text-xl font-semibold text-slate-900">
            Unable to load appointment
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {pageError || "Appointment information is unavailable."}
          </p>

          <button
            type="button"
            onClick={refreshDetails}
            disabled={refreshing}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Try again
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*                               PAGE DATA                                  */
  /* ------------------------------------------------------------------------ */

  const appointment = details.appointment;
  const patient = getPatient(appointment);
  const slot = getSlot(appointment);

  const currentAttendance =
    details.attendance?.attendance ?? appointment.attendance ?? null;

  const canStart =
    appointment.status === "pending" || appointment.status === "confirmed";

  const canComplete = appointment.status === "in-progress";

  const canWriteClinicalRecords =
    appointment.status === "in-progress" || appointment.status === "completed";

  /* ------------------------------------------------------------------------ */
  /*                                   UI                                     */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/dashboard/operator/queue"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to patient queue
          </Link>

          <h1 className="font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
            Appointment Details
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Review patient information and manage the consultation.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshDetails}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Appointment summary */}
      <section className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Booking reference
            </p>

            <h2 className="mt-2 break-all text-xl font-bold text-slate-900">
              {appointment.bookingReference || appointment._id}
            </h2>

            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                  appointment.status
                )}`}
              >
                {appointment.status.replace("-", " ")}
              </span>

              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                {appointment.consultationMode}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50 px-5 py-4">
            <p className="text-xs font-medium text-emerald-800">
              Consultation fee
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {appointment.currency || "BDT"}{" "}
              {appointment.consultationFee.toLocaleString("en-BD")}
            </p>
            <p className="mt-1 text-xs capitalize text-emerald-700">
              Payment: {appointment.paymentStatus || "Not specified"}
            </p>
          </div>
        </div>
      </section>

      {/* Patient and appointment information */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <UserRound className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Patient Information
              </h2>
              <p className="text-xs text-slate-500">
                Registered patient details
              </p>
            </div>
          </div>

          {patient ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-400">Full name</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {patient.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Email address</p>
                <p className="mt-1 break-all text-sm text-slate-700">
                  {patient.email}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Phone number</p>
                <p className="mt-1 text-sm text-slate-700">
                  {patient.phoneNumber || "Not provided"}
                </p>
              </div>

              {patient.bio && (
                <div>
                  <p className="text-xs text-slate-400">Patient bio</p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">
                    {patient.bio}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              Patient information is not populated by the server.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CalendarDays className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Appointment Information
              </h2>
              <p className="text-xs text-slate-500">
                Schedule and consultation details
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">Appointment date</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatDate(appointment.appointmentDate)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Time</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Clock3 className="h-4 w-4 text-emerald-700" />
                {slot
                  ? `${formatTime(slot.startTime)} - ${formatTime(
                      slot.endTime
                    )}`
                  : "Slot information unavailable"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Clinic</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {getClinicName(appointment)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Consultation mode</p>
              <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                {appointment.consultationMode}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Symptoms and patient notes */}
      {(appointment.symptoms || appointment.patientNotes) && (
        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <MessageSquareText className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Patient Concerns
              </h2>
              <p className="text-xs text-slate-500">
                Information submitted during booking
              </p>
            </div>
          </div>

          {appointment.symptoms && (
            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-500">Symptoms</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {appointment.symptoms}
              </p>
            </div>
          )}

          {appointment.patientNotes && (
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Patient notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {appointment.patientNotes}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Attendance */}
      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-serif text-lg font-bold text-slate-900">
              Attendance Management
            </h2>
            <p className="text-xs text-slate-500">
              Record the patient&apos;s attendance
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-500">Current attendance</p>
            <p className="mt-1 text-lg font-semibold capitalize text-slate-900">
              {currentAttendance || "Not marked"}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleAttendance("present")}
              disabled={attendanceLoading !== null}
              className={`rounded-xl px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                currentAttendance === "present"
                  ? "bg-emerald-700 text-white"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              {attendanceLoading === "present" ? (
                <Loader2 className="inline h-4 w-4 animate-spin" />
              ) : (
                "Mark Present"
              )}
            </button>

            <button
              type="button"
              onClick={() => handleAttendance("absent")}
              disabled={attendanceLoading !== null}
              className={`rounded-xl px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                currentAttendance === "absent"
                  ? "bg-rose-600 text-white"
                  : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              {attendanceLoading === "absent" ? (
                <Loader2 className="inline h-4 w-4 animate-spin" />
              ) : (
                "Mark Absent"
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Consultation progress */}
      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Stethoscope className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-serif text-lg font-bold text-slate-900">
              Consultation Progress
            </h2>
            <p className="text-xs text-slate-500">
              Update the appointment workflow
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-500">Current status</p>
            <span
              className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                appointment.status
              )}`}
            >
              {appointment.status.replace("-", " ")}
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            {canStart && (
              <button
                type="button"
                onClick={() => handleProgress("in-progress")}
                disabled={progressLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                {progressLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Activity className="h-4 w-4" />
                )}
                Start Consultation
              </button>
            )}

            {canComplete && (
              <button
                type="button"
                onClick={() => handleProgress("completed")}
                disabled={progressLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                {progressLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Complete Consultation
              </button>
            )}

            {!canStart && !canComplete && (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                No progress action is available for this status.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Prescription creation */}
      {canWriteClinicalRecords && (
        <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Pill className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Create Prescription
              </h2>
              <p className="text-xs text-slate-500">
                Prepare and save the patient&apos;s prescription
              </p>
            </div>
          </div>

          <form onSubmit={handlePrescriptionSubmit} className="space-y-5">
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
                rows={3}
                required
                placeholder="Enter diagnosis..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-800">Medicines</h3>

                <button
                  type="button"
                  onClick={addMedicine}
                  disabled={medicines.length >= 30}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Add medicine
                </button>
              </div>

              {medicines.map((medicine, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">
                      Medicine {index + 1}
                    </p>

                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedicine(index)}
                        aria-label={`Remove medicine ${index + 1}`}
                        className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs font-medium text-slate-600">
                        Medicine name *
                      </label>
                      <input
                        value={medicine.name}
                        onChange={(event) =>
                          updateMedicine(index, "name", event.target.value)
                        }
                        required
                        placeholder="Medicine name"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-slate-600">
                        Dosage *
                      </label>
                      <input
                        value={medicine.dosage}
                        onChange={(event) =>
                          updateMedicine(index, "dosage", event.target.value)
                        }
                        required
                        placeholder="e.g. 500 mg"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-slate-600">
                        Frequency *
                      </label>
                      <input
                        value={medicine.frequency}
                        onChange={(event) =>
                          updateMedicine(index, "frequency", event.target.value)
                        }
                        required
                        placeholder="e.g. Twice daily"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-slate-600">
                        Duration *
                      </label>
                      <input
                        value={medicine.duration}
                        onChange={(event) =>
                          updateMedicine(index, "duration", event.target.value)
                        }
                        required
                        placeholder="e.g. 7 days"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="mb-2 block text-xs font-medium text-slate-600">
                      Instructions
                    </label>
                    <input
                      value={medicine.instructions || ""}
                      onChange={(event) =>
                        updateMedicine(
                          index,
                          "instructions",
                          event.target.value
                        )
                      }
                      placeholder="Additional medicine instructions"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="followUpDate"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Follow-up date
                </label>

                <input
                  id="followUpDate"
                  type="date"
                  value={followUpDate}
                  onChange={(event) => setFollowUpDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="prescriptionAdvice"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Additional advice
                </label>

                <input
                  id="prescriptionAdvice"
                  value={advice}
                  onChange={(event) => setAdvice(event.target.value)}
                  placeholder="Additional advice"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={prescriptionLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {prescriptionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Prescription
            </button>
          </form>
        </section>
      )}

      {/* Existing prescriptions */}
      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Pill className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-serif text-lg font-bold text-slate-900">
              Prescription History
            </h2>
            <p className="text-xs text-slate-500">
              Previously saved prescriptions
            </p>
          </div>
        </div>

        {details.prescriptions.length > 0 ? (
          <div className="space-y-4">
            {details.prescriptions.map((prescription) => (
              <div
                key={prescription._id}
                className="rounded-2xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">Diagnosis</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {prescription.diagnosis}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500">
                    {formatDate(prescription.issuedAt)}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  {prescription.medicines.map((medicine, index) => (
                    <div
                      key={`${prescription._id}-${index}`}
                      className="rounded-xl bg-slate-50 p-3"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        {medicine.name}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {medicine.dosage} · {medicine.frequency} ·{" "}
                        {medicine.duration}
                      </p>

                      {medicine.instructions && (
                        <p className="mt-1 text-xs text-slate-600">
                          {medicine.instructions}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {prescription.advice && (
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    <strong>Advice:</strong> {prescription.advice}
                  </p>
                )}

                {prescription.followUpDate && (
                  <p className="mt-2 text-xs text-slate-500">
                    Follow-up: {formatDate(prescription.followUpDate)}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            No prescriptions have been recorded for this appointment.
          </p>
        )}
      </section>

      {/* Consultation notes and attachments */}
      <ConsultationAttachments
        appointmentId={appointmentId}
        notes={details.consultationNotes}
        onSaved={refreshDetails}
      />

      {/* Footer navigation */}
      <div className="flex flex-col justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
        <Link
          href="/dashboard/operator/queue"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Patient Queue
        </Link>

        <Link
          href="/dashboard/operator/analytics"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <Wallet className="h-4 w-4" />
          View Analytics
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            PAGE SUSPENSE WRAPPER                          */
/* -------------------------------------------------------------------------- */

export default function OperatorAppointmentDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-9 w-9 animate-spin text-emerald-700" />
            <p className="text-sm text-slate-500">
              Loading appointment details...
            </p>
          </div>
        </div>
      }
    >
      <OperatorAppointmentDetailsContent />
    </Suspense>
  );
}
