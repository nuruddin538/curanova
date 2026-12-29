"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Stethoscope,
  Video,
} from "lucide-react";

import { apiRequest, ApiError } from "@/lib/services/api";
import { useAuth } from "@/providers/auth-provider";

type ConsultationMode = "online" | "in-person";

interface Slot {
  _id: string;
  // Public slots populate doctorId with a Doctor object; unpopulated responses may be a string.
  doctorId: string | { _id: string };
  clinicId?: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  consultationMode: ConsultationMode;
  status: "available" | "booked" | "blocked";
  isActive: boolean;
}

interface SlotsResponse {
  success: boolean;
  message?: string;
  data: Slot[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface BookingResponse {
  success: boolean;
  message: string;
  data?: {
    appointment?: {
      _id?: string;
      id?: string;
      bookingReference?: string;
    };
    _id?: string;
    id?: string;
    bookingReference?: string;
  };
}

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-BD").format(amount);

const getSlotDoctorId = (doctorId: Slot["doctorId"]): string =>
  typeof doctorId === "string" ? doctorId : doctorId?._id ?? "";

const formatDate = (value: string) => {
  if (!value) return "Not selected";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  return new Intl.DateTimeFormat("en-BD", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "Only an authenticated patient can book an appointment.";
    }

    if (error.status === 409) {
      return "This slot has just been booked by someone else. Please select another available slot.";
    }

    return error.message;
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function StatLabel({ title, value }: { title: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{title}</p>
      <p className="mt-1 break-words font-medium text-slate-800">{value}</p>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <p className="text-xs text-slate-500">{title}</p>
        <p className="mt-1 text-xl font-semibold text-slate-900">{value}</p>
      </div>
      <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
        <Icon size={20} />
      </span>
    </div>
  );
}

export default function BookingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const doctorId = searchParams.get("doctorId") ?? "";

  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<ConsultationMode>("online");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState("");

  const [symptoms, setSymptoms] = useState("");
  const [patientNotes, setPatientNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const isPatient = user?.role === "patient";

  const selectedSlot = useMemo(
    () => slots.find((slot) => slot._id === selectedSlotId) ?? null,
    [slots, selectedSlotId]
  );

  const loadSlots = useCallback(
    async (showRefreshState = false) => {
      if (!doctorId) {
        setSlots([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSelectedSlotId("");

      try {
        const params = new URLSearchParams({
          page: "1",
          limit: "100",
          doctorId,
          date,
          consultationMode: mode,
        });

        const response = await apiRequest<SlotsResponse>(
          `/slots/available?${params.toString()}`,
          {
            method: "GET",
            authenticated: false,
            cache: "no-store",
          }
        );

        if (!response.success) {
          throw new Error(
            response.message || "Unable to load available slots."
          );
        }

        const availableSlots = (response.data ?? []).filter(
          (slot) =>
            slot.status === "available" &&
            slot.isActive &&
            getSlotDoctorId(slot.doctorId) === doctorId &&
            slot.consultationMode === mode
        );

        setSlots(availableSlots);
      } catch (loadError) {
        setSlots([]);
        setError(getErrorMessage(loadError));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [doctorId, date, mode]
  );

  // Schedule the initial request outside the synchronous effect body.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSlots();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadSlots]);

  const handleBooking = async () => {
    if (booking) return;

    if (!isAuthenticated) {
      router.push("/sign-in");
      return;
    }

    if (!isPatient) {
      setError("Only patient accounts can book appointments.");
      return;
    }

    if (!selectedSlot) {
      setError("Please select an available appointment slot.");
      return;
    }

    setBooking(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<BookingResponse>("/appointments", {
        method: "POST",
        authenticated: true,
        body: {
          slotId: selectedSlot._id,
          symptoms: symptoms.trim(),
          patientNotes: patientNotes.trim(),
        },
      });

      if (!response.success) {
        throw new Error(response.message || "Appointment booking failed.");
      }

      setSuccess(
        response.message || "Your appointment has been booked successfully."
      );

      setSelectedSlotId("");

      window.setTimeout(() => {
        router.push("/dashboard/patient/appointments");
        router.refresh();
      }, 1200);
    } catch (bookingError) {
      const message = getErrorMessage(bookingError);

      setError(message);

      if (bookingError instanceof ApiError && bookingError.status === 409) {
        await loadSlots(true);
      }
    } finally {
      setBooking(false);
    }
  };

  if (!doctorId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9] px-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto text-red-500" size={38} />

          <h1 className="mt-4 text-xl font-semibold text-slate-900">
            Doctor not selected
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Please select a doctor before booking an appointment.
          </p>

          <Link
            href="/doctors"
            className="mt-6 inline-flex rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Find a Doctor
          </Link>
        </div>
      </main>
    );
  }

  const accessError =
    !authLoading && isAuthenticated && !isPatient
      ? "Appointment booking is available only to patient accounts."
      : "";

  return (
    <main className="min-h-screen bg-[#f7faf9] px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/doctors"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Back to doctors
        </Link>

        <header className="mt-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Stethoscope size={24} />
            </div>

            <div>
              <p className="text-sm font-medium text-emerald-700">
                CuraNova Appointment
              </p>

              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Book your appointment
              </h1>
            </div>
          </div>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
            Choose your consultation date, consultation type and an available
            time slot. Your appointment will be reserved after the server
            confirms availability.
          </p>
        </header>

        <div className="mt-8 grid gap-7 lg:grid-cols-[1fr_340px]">
          <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold text-slate-900">
                1. Choose consultation details
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                    <CalendarDays size={16} className="text-emerald-700" />
                    Appointment date
                  </span>

                  <input
                    type="date"
                    min={today()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    disabled={booking}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-600 disabled:opacity-60"
                  />
                </label>

                <div>
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Consultation mode
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={booking}
                      onClick={() => setMode("online")}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                        mode === "online"
                          ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 text-slate-600 hover:border-emerald-300"
                      }`}
                    >
                      <Video size={16} />
                      Online
                    </button>

                    <button
                      type="button"
                      disabled={booking}
                      onClick={() => setMode("in-person")}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                        mode === "in-person"
                          ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 text-slate-600 hover:border-emerald-300"
                      }`}
                    >
                      <MapPin size={16} />
                      In-person
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    2. Select an available time
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(date)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadSlots(true)}
                  disabled={loading || refreshing || booking}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  Refresh slots
                </button>
              </div>

              {loading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <div className="text-center">
                    <LoaderCircle
                      size={30}
                      className="mx-auto animate-spin text-emerald-700"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading available slots...
                    </p>
                  </div>
                </div>
              ) : slots.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                  <Clock3 size={32} className="mx-auto text-slate-400" />

                  <h3 className="mt-3 font-semibold text-slate-800">
                    No available slots
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    There are no available slots for this date and consultation
                    mode. Try another date or mode.
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {slots.map((slot) => {
                    const selected = selectedSlotId === slot._id;

                    return (
                      <button
                        key={slot._id}
                        type="button"
                        disabled={booking}
                        onClick={() => {
                          setSelectedSlotId(slot._id);
                          setError("");
                        }}
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700"
                            : "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        <span className="block text-sm font-semibold text-slate-900">
                          {slot.startTime} – {slot.endTime}
                        </span>

                        <span className="mt-2 block text-xs font-medium text-emerald-700">
                          ৳{formatMoney(slot.consultationFee)}
                        </span>

                        {selected && (
                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 size={13} />
                            Selected
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold text-slate-900">
                3. Additional information
              </h2>

              <label className="mt-5 block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Symptoms
                  <span className="ml-1 font-normal text-slate-400">
                    (optional)
                  </span>
                </span>

                <textarea
                  value={symptoms}
                  onChange={(event) => setSymptoms(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  disabled={booking}
                  placeholder="Briefly describe your symptoms..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-600 disabled:opacity-60"
                />
              </label>

              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Notes for the doctor
                  <span className="ml-1 font-normal text-slate-400">
                    (optional)
                  </span>
                </span>

                <textarea
                  value={patientNotes}
                  onChange={(event) => setPatientNotes(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  disabled={booking}
                  placeholder="Anything else the doctor should know..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-600 disabled:opacity-60"
                />
              </label>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-6">
            <h2 className="font-semibold text-slate-900">
              Appointment summary
            </h2>

            <div className="mt-5 space-y-4 text-sm">
              <StatLabel title="Doctor reference" value={doctorId} />

              <div className="border-t border-slate-100 pt-4">
                <StatLabel title="Date" value={formatDate(date)} />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <StatLabel
                  title="Consultation mode"
                  value={mode === "in-person" ? "In-person" : "Online"}
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <StatLabel
                  title="Selected time"
                  value={
                    selectedSlot
                      ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                      : "No slot selected"
                  }
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400">Consultation fee</p>
                <p className="mt-1 text-2xl font-semibold text-emerald-700">
                  {selectedSlot
                    ? `৳${formatMoney(selectedSlot.consultationFee)}`
                    : "—"}
                </p>
              </div>
            </div>

            {(error || accessError) && (
              <div
                role="alert"
                className="mt-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{accessError || error}</p>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mt-5 flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            {!authLoading && !isAuthenticated && (
              <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                Please sign in with your patient account before confirming this
                appointment.
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleBooking()}
              disabled={
                booking ||
                loading ||
                !selectedSlot ||
                authLoading ||
                !isAuthenticated ||
                !isPatient
              }
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {booking ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Booking appointment...
                </>
              ) : (
                "Confirm appointment"
              )}
            </button>

            <p className="mt-3 text-center text-xs leading-5 text-slate-400">
              Your slot is confirmed only after the server successfully
              processes your booking request.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
