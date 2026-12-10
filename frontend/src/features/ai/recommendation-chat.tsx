"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { eventCategories, formatEventDate, formatEventPrice } from "@/features/events/catalog";
import { EventCard } from "@/features/events/event-card";
import { catalogEventFromApi, type ApiEvent } from "@/features/events/event-data";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import {
  hasSearchDetails, missingDetail, parseRecommendationTurn,
  type CompleteDetails, type Detail, type SearchDetails,
} from "./recommendation-conversation";

type Matches = {
  data: { event: ApiEvent; booking_date?: string; estimated_total: string; over_budget_by?: string; reason: string }[];
  meta: { source: "ai" | "catalog"; match?: "budget_alternatives" | "availability" };
};

type Message =
  | { role: "assistant" | "customer"; text: string; result?: undefined; refine?: boolean }
  | { role: "assistant"; text: string; result: { matches: Matches; search: CompleteDetails }; refine?: undefined };

const welcome: Message = {
  role: "assistant",
  text: "Tell me what you’re planning. For example, “Find a concert in Dhaka on 12 December for 4 people under ৳5,000.”",
};

const prompts: Record<Detail, string> = {
  category: "What kind of event are you looking for?",
  date: "What date works for you? You can say “tomorrow,” “12 December,” or “by 15 December.”",
  group_size: "How many people are in your group?",
  budget: "What’s your total budget for the group in BDT?",
  location: "Which district or area should I look in? You can also say “anywhere.”",
  preferences: "What would you like me to consider? For example, “an outdoor venue.”",
};

const categories = eventCategories.map(({ name }) => name);
const quickReplies: Partial<Record<Detail, string[]>> = {
  category: categories,
  date: ["Today", "Tomorrow"],
  location: ["Anywhere"],
  preferences: ["No preference"],
};
const starters = ["Concert in Dhaka", "Plan a birthday", "Find a wedding package"];
const dhakaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
});

export function RecommendationChat({ apiBase, canBook }: { apiBase: string; canBook: boolean }) {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [details, setDetails] = useState<SearchDetails>({});
  const [editing, setEditing] = useState<Detail>();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const transcript = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const searching = useRef(false);

  const asked = editing ?? missingDetail(details);
  const replies = messages.length === 1 ? starters : asked ? quickReplies[asked] ?? [] : [];
  const lastMessage = messages.at(-1);
  const offerChanges = !busy && !asked && (lastMessage?.refine || lastMessage?.result?.matches.meta.match === "budget_alternatives");

  useEffect(() => {
    const log = transcript.current;
    const last = log?.lastElementChild;
    if (log && last instanceof HTMLElement) log.scrollTop = last.offsetTop - 16;
  }, [messages, busy]);

  function reply(text: string, refine = false) {
    setMessages((current) => [...current, { role: "assistant", text, ...(refine && { refine: true }) }]);
  }

  async function search(criteria: CompleteDetails) {
    searching.current = true;
    setBusy(true);
    setRetry(false);
    try {
      const response = await requestAccountApi(apiBase, "ai/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...criteria, budget_alternatives: true }),
        signal: AbortSignal.timeout(15000),
      });
      const matches: Matches = await response.json();
      const count = matches.data.length;
      const date = formatEventDate(`${criteria.date}T00:00:00+06:00`);
      const budget = criteria.budget === undefined ? undefined : formatEventPrice(criteria.budget);
      const place = criteria.location ? ` in ${criteria.location}` : " across Bangladesh";
      const group = Number(criteria.group_size).toLocaleString("en-BD");
      const timing = `${criteria.date_mode === "by" ? "by" : "on"} ${date}`;
      const request = `${place} for ${group} ${Number(criteria.group_size) === 1 ? "guest" : "guests"} ${timing}`;
      if (count === 0) {
        const listing = criteria.event_type === "service" ? "a listed venue or package" : "a listing";
        reply(`I couldn’t find ${listing} available${request}. Let’s try another date${criteria.location ? " or look across Bangladesh" : ""}.`, true);
        return;
      }
      const cheapest = matches.data[0];
      const text = cheapest.over_budget_by && budget
        ? `The lowest-priced available option${request} is ${formatEventPrice(cheapest.estimated_total)}. That’s ${formatEventPrice(cheapest.over_budget_by)} above your ${budget} budget.`
        : `I found ${count === 1 ? "one match" : `${count} matches`}${request}${budget ? ` within ${budget}` : ""}.`;
      setMessages((current) => [...current, { role: "assistant", text, result: { matches, search: criteria } }]);
    } catch (error) {
      if (error instanceof AccountRequestError) {
        const field = (Object.keys(prompts) as Detail[]).find((key) => error.fields[key]);
        if (field) setEditing(field);
        reply(field ? `${error.fields[field]} ${prompts[field]}` : error.message);
        setRetry(!field && error.status !== 429 && error.status !== 401 && error.status !== 403);
      } else {
        reply("I couldn’t reach the event catalog. Try again in a moment.");
        setRetry(true);
      }
    } finally {
      searching.current = false;
      setBusy(false);
    }
  }

  function send(value: string) {
    const message = value.trim();
    if (!message || searching.current) return;
    setDraft("");
    setRetry(false);
    setMessages((current) => [...current, { role: "customer", text: message }]);

    const changes = parseRecommendationTurn(message, dhakaDate.format(new Date()), asked);
    const next = { ...details, ...changes };
    if (changes.category && changes.category !== details.category && !changes.event_type) delete next.event_type;
    setDetails(next);

    const unresolvedEdit = editing && changes[editing] === undefined ? editing : undefined;
    const focusField = unresolvedEdit ?? missingDetail(next);
    setEditing(unresolvedEdit);
    if (focusField) {
      reply(prompts[focusField]);
      return;
    }
    if (!Object.keys(changes).length) {
      reply("Tell me a new date, group size, budget, or location. You can also say “I prefer an outdoor venue.”");
      return;
    }
    if (hasSearchDetails(next)) void search(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  function askForDate() {
    if (searching.current) return;
    setEditing("date");
    setRetry(false);
    reply(prompts.date);
    composer.current?.focus();
  }

  function reset() {
    setMessages([welcome]);
    setDetails({});
    setEditing(undefined);
    setDraft("");
    setRetry(false);
    composer.current?.focus();
  }

  return (
    <section aria-label="Recommendation chat" className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm shadow-brand-shadow/5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-citrus text-sm text-on-citrus">✦</span>
          <h2 className="text-sm font-semibold text-forest">EventSphere assistant</h2>
        </div>
        <button type="button" onClick={reset} disabled={busy || messages.length === 1}
          className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-forest outline-offset-4 hover:border-sage focus-visible:outline-2 disabled:opacity-50">New chat</button>
      </div>

      <div ref={transcript} role="log" aria-label="Conversation" tabIndex={0}
        className="relative flex h-[clamp(17rem,47dvh,34rem)] flex-col items-stretch gap-4 overflow-y-auto bg-cream p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest sm:p-6">
        {messages.map(({ role, text, result }, index) => (
          <div key={index} className={`min-w-0 ${role === "customer" ? "self-end" : "self-stretch"}`}>
            <p className={`w-fit max-w-full whitespace-pre-wrap wrap-anywhere rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[36rem] ${role === "customer"
              ? "rounded-br-sm bg-brand text-white" : "rounded-bl-sm border border-line bg-surface text-forest"}`}>
              <span className="sr-only">{role === "customer" ? "You: " : "Assistant: "}</span>{text}
            </p>
            {result && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-medium text-moss">
                  {result.matches.meta.match === "budget_alternatives" ? "Closest to your budget · lowest total first"
                    : result.matches.meta.match === "availability" ? "Lowest total first"
                      : result.matches.meta.source === "ai" ? "Ranked with Gemini" : "Sorted by organizer rating"}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {result.matches.data.map((match) => (
                    <EventCard key={match.event.id} event={catalogEventFromApi(match.event, apiBase)} canBook={canBook} recommendation={{
                      reason: match.reason, total: match.estimated_total,
                      overBudgetBy: match.over_budget_by,
                      date: match.booking_date ?? result.search.date, groupSize: result.search.group_size,
                    }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {busy && <p className="w-fit rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 text-sm text-moss">Checking prices and availability…</p>}
      </div>

      <div className="border-t border-line p-4 sm:px-6">
        {((!busy && replies.length > 0) || retry || offerChanges) && (
          <div className="mb-3 flex flex-wrap gap-2" aria-label="Quick replies">
            {replies.map((label) => (
              <button key={label} type="button" onClick={() => send(label)}
                className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-forest outline-offset-2 hover:border-sage hover:bg-cream-shade focus-visible:outline-2">{label}</button>
            ))}
            {retry && hasSearchDetails(details) && (
              <button type="button" onClick={() => void search(details)}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-forest outline-offset-2 hover:border-sage focus-visible:outline-2">Try again</button>
            )}
            {offerChanges && (
              <>
                <button type="button" onClick={askForDate}
                  className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-forest outline-offset-2 hover:border-sage focus-visible:outline-2">Try another date</button>
                {details.location && <button type="button" onClick={() => send("Anywhere")}
                  className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-forest outline-offset-2 hover:border-sage focus-visible:outline-2">Search all districts</button>}
              </>
            )}
          </div>
        )}
        <form onSubmit={submit} className="flex items-end gap-2 sm:gap-3">
          <label htmlFor="recommendation-message" className="sr-only">Your message</label>
          <textarea id="recommendation-message" ref={composer} rows={2} maxLength={400} value={draft}
            placeholder="Tell me what you’re looking for…" onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send(draft);
              }
            }} className={`${organizerFieldClass} resize-none`} />
          <button type="submit" disabled={busy || !draft.trim()} className={`${organizerSaveClass} shrink-0`}>Send <span aria-hidden="true" className="ml-1.5">↑</span></button>
        </form>
      </div>
    </section>
  );
}
