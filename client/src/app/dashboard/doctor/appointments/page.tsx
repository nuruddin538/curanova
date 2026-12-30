import { redirect } from "next/navigation";

/**
 * Backward-compatible route for the appointment link used in the navbar.
 * The doctor's appointment overview is displayed on the doctor dashboard.
 */
export default function DoctorAppointmentsRedirectPage() {
  redirect("/dashboard/doctor");
}
