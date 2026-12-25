import { redirect } from "next/navigation";

/**
 * Keep a single source of truth for operator schedules.
 * The main Schedule & Slots implementation lives in /schedule.
 */
export default function OperatorSlotsPage(): never {
  redirect("/dashboard/operator/schedule");
}
