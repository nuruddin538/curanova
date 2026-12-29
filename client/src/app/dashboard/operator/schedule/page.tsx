"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Plus,
  RefreshCw,
  Trash2,
  Ban,
  CheckCircle2,
  Building2,
  Stethoscope,
  Video,
  Users,
  AlertCircle,
} from "lucide-react";

import {
  getOperatorSlots,
  createOperatorSlot,
  updateOperatorSlot,
  removeOperatorSlot,
  type OperatorSlot,
  type CreateOperatorSlotPayload,
} from "@/lib/api/operator-dashboard";

import {
  getOperatorContext,
  type OperatorContext,
} from "@/lib/api/operator-context";

type ConsultationMode = "online" | "in-person";

function getLocalDate(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return time;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

function formatDate(date: string): string {
  if (!date) return "Select a date";

  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) return date;

  const parsedDate = new Date(Date.UTC(year, month - 1, day, 12));

  return parsedDate.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function getStatusStyle(status: OperatorSlot["status"]) {
  switch (status) {
    case "available":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "booked":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "blocked":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-gray-50 text-gray-600 border-gray-200";
  }
}

export default function OperatorSchedulePage() {
  const [context, setContext] = useState<OperatorContext | null>(null);

  const [selectedClinicId, setSelectedClinicId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [todayDate, setTodayDate] = useState("");

  const [slots, setSlots] = useState<OperatorSlot[]>([]);

  const [isContextLoading, setIsContextLoading] = useState(true);
  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [processingSlotId, setProcessingSlotId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    startTime: "09:00",
    endTime: "09:30",
    consultationFee: "500",
    consultationMode: "in-person" as ConsultationMode,
  });

  // Load operator context
  const loadContext = useCallback(async () => {
    setIsContextLoading(true);
    setError("");

    try {
      const result = await getOperatorContext();

      setContext(result);

      if (result.clinics.length > 0) {
        setSelectedClinicId((current) =>
          current && result.clinics.some((clinic) => clinic.id === current)
            ? current
            : result.clinics[0].id
        );
      }
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsContextLoading(false);
    }
  }, []);

  // Load slots for selected clinic and date
  const loadSlots = useCallback(async () => {
    if (!selectedClinicId || !selectedDate) {
      setSlots([]);
      return;
    }

    setIsSlotsLoading(true);
    setError("");

    try {
      const result = await getOperatorSlots({
        date: selectedDate,
        clinicId: selectedClinicId,
      });

      setSlots(result);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setSlots([]);
    } finally {
      setIsSlotsLoading(false);
    }
  }, [selectedClinicId, selectedDate]);

  // Initialize browser date and load context after mounting
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setTodayDate(getLocalDate());
      setSelectedDate(getLocalDate());
      void loadContext();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadContext]);

  // Load slots when clinic or date changes
  useEffect(() => {
    if (!selectedClinicId || !selectedDate) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void loadSlots();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadSlots, selectedClinicId, selectedDate]);

  // Create a new slot
  const handleCreateSlot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedClinicId) {
      setError("Please select a clinic before creating a slot.");
      return;
    }

    if (!selectedDoctorId) {
      setError("Please select an approved doctor for this clinic.");
      return;
    }

    if (!selectedDate) {
      setError("Please select a schedule date.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setError("End time must be later than start time.");
      return;
    }

    const fee = Number(form.consultationFee);

    if (!Number.isFinite(fee) || fee <= 0 || fee > 100000) {
      setError("Please enter a valid consultation fee.");
      return;
    }

    const payload: CreateOperatorSlotPayload = {
      clinicId: selectedClinicId,
      doctorId: selectedDoctorId,
      date: selectedDate,
      startTime: form.startTime,
      endTime: form.endTime,
      consultationFee: fee,
      consultationMode: form.consultationMode,
    };

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await createOperatorSlot(payload);

      setSuccess("New schedule slot created successfully.");

      await loadSlots();
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Block or unblock a slot
  const handleToggleSlot = async (slot: OperatorSlot) => {
    if (slot.status === "booked" || slot.appointmentId) {
      return;
    }

    const nextStatus = slot.status === "blocked" ? "available" : "blocked";

    setProcessingSlotId(slot._id);
    setError("");
    setSuccess("");

    try {
      await updateOperatorSlot(slot._id, {
        status: nextStatus,
      });

      setSuccess(
        nextStatus === "blocked"
          ? "Slot blocked successfully."
          : "Slot is available again."
      );

      await loadSlots();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setProcessingSlotId(null);
    }
  };

  // Remove a slot
  const handleRemoveSlot = async (slot: OperatorSlot) => {
    if (slot.status === "booked" || slot.appointmentId) {
      return;
    }

    setProcessingSlotId(slot._id);
    setError("");
    setSuccess("");

    try {
      await removeOperatorSlot(slot._id);

      setSuccess("Slot removed successfully.");

      await loadSlots();
    } catch (removeError) {
      setError(getErrorMessage(removeError));
    } finally {
      setProcessingSlotId(null);
    }
  };

  const availableCount = slots.filter(
    (slot) => slot.status === "available" && slot.isActive
  ).length;

  const bookedCount = slots.filter((slot) => slot.status === "booked").length;

  const blockedCount = slots.filter(
    (slot) => slot.status === "blocked" || !slot.isActive
  ).length;

  const selectedClinic = context?.clinics.find(
    (clinic) => clinic.id === selectedClinicId
  );
  const selectedClinicDoctors =
    context?.doctorsByClinic.find((item) => item.clinicId === selectedClinicId)
      ?.doctors ?? [];

  // Context loading state
  if (isContextLoading) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="h-28 rounded-2xl bg-white" />
          <div className="h-64 rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  // Context error state
  if (!context) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
          <AlertCircle className="mb-3 h-8 w-8 text-rose-500" />

          <h1 className="text-xl font-bold text-slate-900">
            Unable to load your schedule
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            {error || "Your operator information could not be loaded."}
          </p>

          <button
            type="button"
            onClick={() => void loadContext()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </main>
    );
  }

  // No approved clinic
  if (context.clinics.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <Building2 className="mb-3 h-8 w-8 text-amber-600" />

          <h1 className="text-xl font-bold text-slate-900">
            No active clinic available
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            You do not currently manage an active and approved clinic. Please
            contact the administrator to review your operator application.
          </p>

          <Link
            href="/dashboard/operator"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/dashboard/operator"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-teal-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Schedule & Slots
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your consultation availability and appointment slots.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSlots()}
            disabled={isSlotsLoading || !selectedDate}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              className={`h-4 w-4 ${isSlotsLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </header>

        {/* Profile and clinic */}
        <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-2xl bg-linear-to-br from-teal-800 to-teal-600 p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-white/15 p-3">
                <Stethoscope className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-sm text-teal-100">Clinic manager</p>

                <h2 className="mt-1 text-lg font-bold">
                  {context.operator.name}
                </h2>

                <p className="mt-1 text-sm text-teal-100">
                  {context.operator.email}
                </p>

                <p className="mt-3 text-xs text-teal-100">
                  Manage schedules for approved doctors in your clinics.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <label
              htmlFor="clinic"
              className="flex items-center gap-2 text-sm font-semibold text-slate-700"
            >
              <Building2 className="h-4 w-4 text-teal-700" />
              Select clinic
            </label>

            <select
              id="clinic"
              value={selectedClinicId}
              onChange={(event) => {
                setSelectedClinicId(event.target.value);
                setSelectedDoctorId("");
              }}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              {context.clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </option>
              ))}
            </select>

            <label
              htmlFor="doctor"
              className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700"
            >
              <Stethoscope className="h-4 w-4 text-teal-700" />
              Select doctor
            </label>
            <select
              id="doctor"
              value={selectedDoctorId}
              onChange={(event) => setSelectedDoctorId(event.target.value)}
              disabled={selectedClinicDoctors.length === 0}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:opacity-50"
            >
              <option value="">
                {selectedClinicDoctors.length
                  ? "Choose a doctor"
                  : "No approved doctors in this clinic"}
              </option>
              {selectedClinicDoctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name} — {doctor.professionalTitle}
                </option>
              ))}
            </select>

            {selectedClinic && (
              <p className="mt-3 text-xs text-slate-500">
                Managing schedule for{" "}
                <span className="font-semibold text-teal-700">
                  {selectedClinic.name}
                </span>
              </p>
            )}
          </div>
        </section>

        {/* Error notification */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Success notification */}
        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">Available</p>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {availableCount}
            </p>

            <p className="mt-1 text-xs text-slate-500">Open for booking</p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">Booked</p>
              <Users className="h-5 w-5 text-blue-600" />
            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {bookedCount}
            </p>

            <p className="mt-1 text-xs text-slate-500">Reserved slots</p>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">Blocked</p>
              <Ban className="h-5 w-5 text-rose-600" />
            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {blockedCount}
            </p>

            <p className="mt-1 text-xs text-slate-500">Unavailable slots</p>
          </div>
        </section>

        {/* Create slot */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
              <Plus className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Create consultation slot
              </h2>

              <p className="text-sm text-slate-500">
                Add a new appointment time to your schedule.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateSlot} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="slot-date"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Date
                </label>

                <input
                  id="slot-date"
                  type="date"
                  min={todayDate || undefined}
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="start-time"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Start time
                </label>

                <input
                  id="start-time"
                  type="time"
                  value={form.startTime}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      startTime: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="end-time"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  End time
                </label>

                <input
                  id="end-time"
                  type="time"
                  value={form.endTime}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      endTime: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="consultation-fee"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Consultation fee (BDT)
                </label>

                <input
                  id="consultation-fee"
                  type="number"
                  min="1"
                  max="100000"
                  step="1"
                  value={form.consultationFee}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      consultationFee: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <div className="max-w-sm">
              <label
                htmlFor="consultation-mode"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Consultation mode
              </label>

              <select
                id="consultation-mode"
                value={form.consultationMode}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    consultationMode: event.target.value as ConsultationMode,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="in-person">In-person consultation</option>
                <option value="online">Online consultation</option>
              </select>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-slate-500">
                Slots are checked against existing schedules to prevent
                overlapping appointments.
              </p>

              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !selectedClinicId ||
                  !selectedDoctorId ||
                  !selectedDate
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}

                {isSubmitting ? "Creating..." : "Create slot"}
              </button>
            </div>
          </form>
        </section>

        {/* Slot list */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Scheduled slots
              </h2>

              <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                <CalendarDays className="h-4 w-4" />
                {formatDate(selectedDate)}
              </p>
            </div>

            <span className="self-start rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 sm:self-auto">
              {slots.length} total slots
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {isSlotsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-24 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <CalendarDays className="h-7 w-7" />
                </div>

                <h3 className="mt-4 font-semibold text-slate-800">
                  No slots scheduled
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Create a consultation slot for this date to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {slots.map((slot) => {
                  const isBooked =
                    slot.status === "booked" || Boolean(slot.appointmentId);

                  const isBlocked = slot.status === "blocked" || !slot.isActive;

                  const isProcessing = processingSlotId === slot._id;

                  return (
                    <article
                      key={slot._id}
                      className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-teal-200 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                          {slot.consultationMode === "online" ? (
                            <Video className="h-5 w-5" />
                          ) : (
                            <Building2 className="h-5 w-5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-slate-900">
                              {formatTime(slot.startTime)} –{" "}
                              {formatTime(slot.endTime)}
                            </h3>

                            <span
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${getStatusStyle(
                                slot.status
                              )}`}
                            >
                              {slot.status}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock3 className="h-3.5 w-3.5" />
                              {slot.consultationMode === "online"
                                ? "Online"
                                : "In-person"}
                            </span>

                            <span className="font-semibold text-slate-700">
                              ৳
                              {Number(slot.consultationFee).toLocaleString(
                                "en-BD"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <button
                          type="button"
                          onClick={() => void handleToggleSlot(slot)}
                          disabled={isBooked || isProcessing}
                          title={
                            isBooked
                              ? "Booked slots cannot be changed"
                              : isBlocked
                              ? "Make this slot available"
                              : "Block this slot"
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isBlocked ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Ban className="h-4 w-4" />
                          )}

                          {isBlocked ? "Unblock" : "Block"}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleRemoveSlot(slot)}
                          disabled={isBooked || isProcessing}
                          title={
                            isBooked
                              ? "Booked slots cannot be removed"
                              : "Remove slot"
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
