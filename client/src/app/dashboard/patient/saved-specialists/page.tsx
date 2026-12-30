"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Heart,
  LoaderCircle,
  Star,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import {
  getSavedSpecialists,
  removeSavedSpecialist,
  type SavedSpecialistItem,
} from "@/lib/api/saved-specialists";

export default function SavedSpecialistsPage() {
  const [items, setItems] = useState<SavedSpecialistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadSavedSpecialists = useCallback(async () => {
    try {
      // Wait for the API request before updating state.
      const savedItems = await getSavedSpecialists();

      setItems(savedItems);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load saved specialists."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function fetchSavedSpecialists() {
      try {
        const savedItems = await getSavedSpecialists();

        if (isMounted) {
          setItems(savedItems);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load saved specialists."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void fetchSavedSpecialists();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleRemove(doctorId: string) {
    setRemovingId(doctorId);

    try {
      await removeSavedSpecialist(doctorId);

      setItems((current) =>
        current.filter((item) => item.doctor.id !== doctorId)
      );

      toast.success("Specialist removed from your wishlist.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to remove specialist."
      );
    } finally {
      setRemovingId(null);
    }
  }

  async function handleRetry() {
    setLoading(true);
    setError("");
    await loadSavedSpecialists();
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
              Your care shortlist
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Saved Specialists
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Keep your preferred doctors close for quick booking.
            </p>
          </div>

          <Link
            href="/doctors"
            className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Find specialists
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
            <LoaderCircle className="mr-2 animate-spin" size={20} />
            Loading saved specialists...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>

            <button
              type="button"
              onClick={() => void handleRetry()}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Heart className="mx-auto text-rose-400" size={38} />

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No saved specialists yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Save a doctor from the specialist directory to see them here.
            </p>

            <Link
              href="/doctors"
              className="mt-5 inline-flex rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white"
            >
              Browse specialists
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {items.map(({ doctor }) => (
              <article
                key={doctor.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex gap-4">
                  <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50">
                    {doctor.avatarUrl ? (
                      <img
                        src={doctor.avatarUrl}
                        alt={doctor.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={32} className="text-emerald-700" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-semibold text-slate-900">
                      {doctor.name}
                    </h2>

                    <p className="mt-1 text-sm text-emerald-700">
                      {doctor.professionalTitle}
                    </p>

                    <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star size={13} fill="currentColor" />
                      {Number(doctor.averageRating || 0).toFixed(1)} (
                      {doctor.totalReviews || 0})
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {doctor.experienceYears} years experience
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRemove(doctor.id)}
                    disabled={removingId === doctor.id}
                    aria-label={`Remove ${doctor.name}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full border border-rose-100 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    {removingId === doctor.id ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                      <Heart size={17} className="fill-rose-500" />
                    )}
                  </button>
                </div>

                {doctor.departments?.length > 0 && (
                  <p className="mt-4 text-sm text-slate-500">
                    {doctor.departments
                      .map((department) => department.name)
                      .join(" · ")}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Link
                    href={`/doctors/${doctor.id}`}
                    className="rounded-xl border border-emerald-700 px-3 py-3 text-center text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    View Profile
                  </Link>

                  {doctor.isAcceptingPatients ? (
                    <Link
                      href={`/appointments/book?doctorId=${doctor.id}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                      <CalendarDays size={16} />
                      Book
                    </Link>
                  ) : (
                    <span className="rounded-xl bg-slate-100 px-3 py-3 text-center text-sm font-semibold text-slate-400">
                      Booking unavailable
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
