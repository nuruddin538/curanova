"use client";

import { useEffect, useState } from "react";
import { Heart, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import {
  getSavedSpecialistIds,
  removeSavedSpecialist,
  saveSpecialist,
} from "@/lib/api/saved-specialists";

export default function SaveSpecialistButton({
  doctorId,
}: {
  doctorId: string;
}) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;

    getSavedSpecialistIds()
      .then((ids) => {
        if (active) setSaved(ids.includes(doctorId));
      })
      .catch(() => {
        // Visitors can browse without signing in.
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [doctorId]);

  async function toggleSaved() {
    if (loading || updating) return;

    setUpdating(true);

    try {
      if (saved) {
        await removeSavedSpecialist(doctorId);
        setSaved(false);
        toast.success("Removed from Saved Specialists.");
      } else {
        await saveSpecialist(doctorId);
        setSaved(true);
        toast.success("Specialist saved successfully.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Please sign in to save this specialist."
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggleSaved}
      disabled={loading || updating}
      aria-label={saved ? "Remove from Saved Specialists" : "Save Specialist"}
      aria-pressed={saved}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm transition ${
        saved
          ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
          : "border-emerald-200 bg-white text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50"
      } disabled:cursor-wait disabled:opacity-60`}
    >
      {loading || updating ? (
        <LoaderCircle size={17} className="animate-spin" />
      ) : (
        <Heart
          size={17}
          className={saved ? "fill-rose-500 text-rose-500" : ""}
        />
      )}

      {saved ? "Saved Specialist" : "Save Specialist"}
    </button>
  );
}
