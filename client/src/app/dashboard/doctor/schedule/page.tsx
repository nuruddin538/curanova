"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiRequest } from "@/lib/services/api";

type ConsultationMode = "online" | "in-person";
type SlotStatus = "available" | "booked" | "blocked";

interface Slot {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  consultationMode: ConsultationMode;
  status: SlotStatus;
  isActive: boolean;
}

interface SlotsResponse {
  success: boolean;
  message?: string;
  data: Slot[];
}

interface SlotResponse {
  success: boolean;
  message?: string;
  data: Slot;
}

function localDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function displayDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "Your doctor session has expired. Please sign in again.";
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function DoctorSchedulePage() {
  const [date, setDate] = useState(() => localDate(new Date()));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:30");
  const [mode, setMode] = useState<ConsultationMode>("online");
  const [fee, setFee] = useState("800");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Only the latest slot-list request is allowed to update the UI.
  const requestIdRef = useRef(0);

  const loadSlots = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
      const result = await apiRequest<SlotsResponse>(
        `/slots/my?page=1&limit=100&date=${date}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (requestId !== requestIdRef.current) return;

      setSlots(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setError(errorMessage(err));
      setSlots([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [date]);

  // Initial loading and date changes.
  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestIdRef.current;

    async function fetchInitialSlots() {
      try {
        const result = await apiRequest<SlotsResponse>(
          `/slots/my?page=1&limit=100&date=${date}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        if (cancelled || requestId !== requestIdRef.current) return;

        setSlots(Array.isArray(result.data) ? result.data : []);
        setError("");
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;

        setError(errorMessage(err));
        setSlots([]);
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    void fetchInitialSlots();

    return () => {
      cancelled = true;
    };
  }, [date]);

  async function createSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (startTime >= endTime) {
      toast.error("End time must be later than start time.");
      return;
    }

    const amount = Number(fee);

    if (!Number.isFinite(amount) || amount < 0) {
      toast.error("Enter a valid consultation fee.");
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest<SlotResponse>("/slots", {
        method: "POST",
        body: {
          date: new Date(`${date}T00:00:00`),
          startTime,
          endTime,
          consultationFee: amount,
          consultationMode: mode,
        },
      });

      toast.success(result.message || "Availability created successfully.");

      // Invalidate any older list request before fetching the new list.
      await loadSlots();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleSlot(slot: Slot) {
    try {
      const result = await apiRequest<SlotResponse>(`/slots/${slot._id}`, {
        method: "PATCH",
        body: {
          isActive: !slot.isActive,
        },
      });

      toast.success(result.message || "Slot updated.");
      await loadSlots();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function deactivateSlot(slot: Slot) {
    if (slot.status === "booked") {
      toast.error("Booked slots cannot be removed.");
      return;
    }

    try {
      const result = await apiRequest<SlotResponse>(`/slots/${slot._id}`, {
        method: "DELETE",
      });

      toast.success(result.message || "Slot removed.");
      await loadSlots();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const availableCount = slots.filter(
    (slot) => slot.status === "available" && slot.isActive
  ).length;

  const bookedCount = slots.filter((slot) => slot.status === "booked").length;

  return (
    <main className="min-h-full bg-[#F2F7F5] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          href="/dashboard/doctor"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#526B61] hover:text-[#08796D]"
        >
          <ArrowLeft size={17} />
          Back to Doctor Dashboard
        </Link>

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#08796D]">
              Doctor Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#073B3A]">
              Schedule &amp; Availability
            </h1>

            <p className="mt-2 text-sm text-[#6B8177]">
              Create and manage the appointment times patients can book.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSlots()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#CFE1D8] bg-white px-4 py-2.5 text-sm font-semibold text-[#24584B] hover:bg-[#F7FBF9] disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#DCEAE3] bg-white p-5">
            <p className="text-sm text-[#789087]">Selected date</p>
            <p className="mt-2 text-2xl font-bold text-[#073B3A]">
              {displayDate(date)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCEAE3] bg-white p-5">
            <p className="text-sm text-[#789087]">Available slots</p>
            <p className="mt-2 text-2xl font-bold text-[#08796D]">
              {availableCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCEAE3] bg-white p-5">
            <p className="text-sm text-[#789087]">Booked slots</p>
            <p className="mt-2 text-2xl font-bold text-[#073B3A]">
              {bookedCount}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DCEAE3] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-[#E8F7F0] p-3 text-[#08796D]">
              <Plus size={20} />
            </span>

            <div>
              <h2 className="text-lg font-bold text-[#073B3A]">
                Create available slot
              </h2>

              <p className="text-sm text-[#789087]">
                Only enabled consultation modes can be published.
              </p>
            </div>
          </div>

          <form
            onSubmit={createSlot}
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
          >
            <label className="text-sm font-semibold text-[#355B50]">
              Date
              <input
                type="date"
                min={localDate(new Date())}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                className="mt-2 w-full rounded-xl border border-[#D7E5DE] px-3 py-3 font-normal text-slate-800 outline-none focus:border-[#08796D]"
              />
            </label>

            <label className="text-sm font-semibold text-[#355B50]">
              Start time
              <input
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                required
                className="mt-2 w-full rounded-xl border border-[#D7E5DE] px-3 py-3 font-normal text-slate-800 outline-none focus:border-[#08796D]"
              />
            </label>

            <label className="text-sm font-semibold text-[#355B50]">
              End time
              <input
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                required
                className="mt-2 w-full rounded-xl border border-[#D7E5DE] px-3 py-3 font-normal text-slate-800 outline-none focus:border-[#08796D]"
              />
            </label>

            <label className="text-sm font-semibold text-[#355B50]">
              Consultation mode
              <select
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value as ConsultationMode)
                }
                className="mt-2 w-full rounded-xl border border-[#D7E5DE] bg-white px-3 py-3 font-normal text-slate-800 outline-none focus:border-[#08796D]"
              >
                <option value="online">Online consultation</option>
                <option value="in-person">In-person consultation</option>
              </select>
            </label>

            <label className="text-sm font-semibold text-[#355B50]">
              Fee (BDT)
              <input
                type="number"
                min="0"
                step="1"
                value={fee}
                onChange={(event) => setFee(event.target.value)}
                required
                className="mt-2 w-full rounded-xl border border-[#D7E5DE] px-3 py-3 font-normal text-slate-800 outline-none focus:border-[#08796D]"
              />
            </label>

            <div className="md:col-span-2 xl:col-span-5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08796D] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#075B53] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}
                Create slot
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#DCEAE3] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F0EB] px-5 py-5 sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-[#073B3A]">Your slots</h2>

              <p className="mt-1 text-sm text-[#789087]">
                Slots for the selected date
              </p>
            </div>

            <label className="text-sm font-semibold text-[#355B50]">
              Filter date
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="ml-2 rounded-lg border border-[#D7E5DE] px-3 py-2 font-normal"
              />
            </label>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-12 text-sm text-[#789087]">
              <LoaderCircle className="animate-spin" size={20} />
              Loading your slots...
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="font-semibold text-red-700">{error}</p>

              <p className="mt-2 text-sm text-slate-500">
                Make sure you are signed in with an approved, active Doctor
                account and that booking is enabled.
              </p>

              <button
                type="button"
                onClick={() => void loadSlots()}
                className="mt-4 rounded-lg bg-[#08796D] px-4 py-2 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : slots.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarDays className="mx-auto text-[#9BB6A9]" size={34} />

              <h3 className="mt-3 font-bold text-[#073B3A]">
                No slots for this date
              </h3>

              <p className="mt-1 text-sm text-[#789087]">
                Create an availability slot above to let patients book
                appointments.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2EF]">
              {slots.map((slot) => (
                <article
                  key={slot._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="rounded-xl bg-[#F0F8F4] p-3 text-[#08796D]">
                      <Clock3 size={20} />
                    </div>

                    <div>
                      <p className="font-bold text-[#173E37]">
                        {slot.startTime} – {slot.endTime}
                      </p>

                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#789087]">
                        <span className="inline-flex items-center gap-1">
                          {slot.consultationMode === "online" ? (
                            <Video size={13} />
                          ) : (
                            <MapPin size={13} />
                          )}

                          {slot.consultationMode === "online"
                            ? "Online"
                            : "In-person"}
                        </span>

                        <span>·</span>
                        <span>৳{slot.consultationFee}</span>
                        <span>·</span>
                        <span>{slot.status}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={slot.status === "booked"}
                      onClick={() => void toggleSlot(slot)}
                      className={`rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-40 ${
                        slot.isActive
                          ? "bg-amber-50 text-amber-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {slot.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      disabled={slot.status === "booked" || !slot.isActive}
                      onClick={() => void deactivateSlot(slot)}
                      aria-label="Remove slot"
                      className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-[#82958D]">
          Note: Booked slots cannot be edited or removed. If your doctor profile
          is not approved, inactive, or not accepting patients, contact the
          administrator to enable booking.
        </p>
      </div>
    </main>
  );
}
