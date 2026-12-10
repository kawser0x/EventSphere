"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

type AssistantResponse = {
  data: { reply: string; description: string; steps: string[] };
  meta: { source: "ai" | "template" };
};

type Turn = { request: string; answer: AssistantResponse };

const starters = [
  { label: "Wedding description", request: "Write a wedding package description and suggest how to plan the reception." },
  { label: "Birthday package", request: "Draft a birthday party package description and suggest how to organize it." },
  { label: "Concert listing", request: "Write a live concert listing description and suggest a planning checklist." },
];

const chipClass = "rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-forest outline-offset-2 hover:border-sage hover:bg-cream-shade focus-visible:outline-2 disabled:opacity-50";
const questionClass = "ml-auto w-fit max-w-[90%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-br-sm bg-brand px-4 py-3 text-sm text-white";

export function OrganizerAssistantChat({ apiBase }: { apiBase: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState<{ index: number; message: string }>();
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, pending]);

  async function send(value: string) {
    const request = value.trim();
    if (!request || sending.current) return;
    sending.current = true;
    setPending(request);
    setDraft("");
    setError("");

    const messages = turns.slice(-3).flatMap(({ request, answer }) => [
      { role: "user", content: request },
      { role: "assistant", content: [answer.data.reply, answer.data.description, ...answer.data.steps].filter(Boolean).join("\n\n") },
    ]);
    messages.push({ role: "user", content: request });

    try {
      const response = await requestAccountApi(apiBase, "ai/organizer-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(15000),
      });
      const answer: AssistantResponse = await response.json();
      setTurns((current) => [...current, { request, answer }]);
    } catch (failure) {
      setDraft((current) => current || request);
      setError(failure instanceof AccountRequestError ? failure.message : "Couldn’t reach the organizer assistant. Try sending your message again.");
    } finally {
      setPending("");
      sending.current = false;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  function reset() {
    setTurns([]);
    setDraft("");
    setError("");
    setCopyStatus(undefined);
    inputRef.current?.focus();
  }

  async function copyDescription(description: string, index: number) {
    try {
      await navigator.clipboard.writeText(description);
      setCopyStatus({ index, message: "Description copied." });
    } catch {
      setCopyStatus({ index, message: "Select the description text to copy it." });
    }
  }

  return (
    <section aria-label="Organizer assistant" className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm shadow-brand-shadow/5">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-6">
        <h2 className="text-sm font-semibold text-forest">Organizer assistant</h2>
        <button type="button" onClick={reset} disabled={Boolean(pending) || !(turns.length || draft || error)} className={chipClass}>New chat</button>
      </div>

      <div ref={logRef} role="log" aria-label="Conversation" tabIndex={0}
        className="h-[clamp(17rem,50dvh,34rem)] space-y-4 overflow-y-auto bg-cream p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest sm:p-6">
        <p className="w-fit rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 text-sm leading-relaxed">
          Tell me about your event. Include confirmed details like the venue, date, guest count, and what guests can expect.
        </p>
        {turns.map(({ request, answer }, index) => (
          <div key={index} className="space-y-3">
            <p className={questionClass}><span className="sr-only">You: </span>{request}</p>
            <div className="max-w-[42rem] space-y-4 rounded-2xl rounded-bl-sm border border-line bg-surface p-4 text-sm leading-relaxed">
              {answer.meta.source === "template" && (answer.data.description || answer.data.steps.length > 0) && (
                <p className="text-xs font-semibold text-moss">Starter template</p>
              )}
              <p className="whitespace-pre-wrap wrap-anywhere"><span className="sr-only">Assistant: </span>{answer.data.reply}</p>
              {answer.data.description && (
                <section className="rounded-xl border border-line bg-cream p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Listing description</h3>
                    <button type="button" onClick={() => void copyDescription(answer.data.description, index)} className={chipClass}>Copy description</button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{answer.data.description}</p>
                  {copyStatus?.index === index && <p role="status" className="mt-2 text-xs text-moss">{copyStatus.message}</p>}
                </section>
              )}
              {answer.data.steps.length > 0 && (
                <section>
                  <h3 className="font-semibold">Planning checklist</h3>
                  <ol className="mt-1.5 list-decimal space-y-1.5 pl-5">
                    {answer.data.steps.map((step, number) => <li key={number} className="wrap-anywhere">{step}</li>)}
                  </ol>
                </section>
              )}
            </div>
          </div>
        ))}
        {pending && <>
          <p className={questionClass}><span className="sr-only">You: </span>{pending}</p>
          <p className="w-fit rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 text-sm text-moss">Preparing your reply…</p>
        </>}
      </div>

      <div className="border-t border-line p-4 sm:px-6">
        {turns.length === 0 && !pending && !error && (
          <div aria-label="Example requests" className="mb-3 flex flex-wrap gap-2">
            {starters.map(({ label, request }) => (
              <button key={label} type="button" className={chipClass} onClick={() => void send(request)}>{label}</button>
            ))}
          </div>
        )}
        {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
        <form onSubmit={submit} className="flex items-end gap-2 sm:gap-3">
          <label htmlFor="organizer-assistant-message" className="sr-only">Your message</label>
          <textarea id="organizer-assistant-message" ref={inputRef} rows={2} maxLength={800} value={draft}
            placeholder="Ask for a listing description or planning advice…" onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }} className={`${organizerFieldClass} resize-y`} />
          <button type="submit" disabled={Boolean(pending) || !draft.trim()} className={`${organizerSaveClass} shrink-0`}>Send</button>
        </form>
      </div>
    </section>
  );
}
