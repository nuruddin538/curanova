import { redirect } from "next/navigation";

/**
 * Backward-compatible route for the operator appointment link used in the navbar.
 * The operator's appointment list is the Patient Queue page.
 */
export default function OperatorAppointmentsRedirectPage() {
  redirect("/dashboard/operator/queue");
}
