import { Suspense } from "react";
import BookingClient from "./booking-client";

export const instant = false;

export default function BookAppointmentPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
          <p className="text-sm text-slate-500">Loading booking page...</p>
        </main>
      }
    >
      <BookingClient />
    </Suspense>
  );
}
