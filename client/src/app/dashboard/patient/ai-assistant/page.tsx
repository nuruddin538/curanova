import type { ReactNode } from "react";
import AIAssistantClient from "./ai-assistant-client";

// Opt this page out of Instant Navigation validation.
export const instant = false;

export default function PatientAIAssistantPage(): ReactNode {
  return <AIAssistantClient />;
}
