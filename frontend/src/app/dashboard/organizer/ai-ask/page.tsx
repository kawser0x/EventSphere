import type { Metadata } from "next";
import { OrganizerAssistantChat } from "@/features/ai/organizer-assistant-chat";
import { requireOrganizerDashboard } from "@/features/events/management-api";
import { apiUrl } from "@/lib/api-url";

export const metadata: Metadata = {
  title: "Organizer AI Ask | EventSphere",
  description: "Draft event listings and plan events with the organizer assistant.",
};

export default async function OrganizerAiAskPage() {
  await requireOrganizerDashboard();

  return (
    <div className="max-w-4xl space-y-4 sm:space-y-5">
      <header>
        <h1 className="text-[clamp(1.65rem,4vw,2.25rem)] leading-tight font-semibold tracking-tight text-deep-forest">AI Ask for organizers</h1>
        <p className="mt-2 text-sm text-moss">Draft a listing description or get a planning checklist for your event.</p>
      </header>
      <OrganizerAssistantChat apiBase={apiUrl("").href} />
    </div>
  );
}
