import Link from "next/link";
import { categoryName, formatEventDate } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import {
  applicationStatusStyles,
  applicationStatuses,
  organizerCategories,
  type ApplicationResponse,
  type ApplicationStatus,
  type OrganizerApplication,
  type ReviewQueueResponse,
} from "./application";
import { ApplicationForm } from "./application-form";
import { DocumentDownloads } from "./document-downloads";
import { ReviewForm } from "./review-form";

function ApplicationSummary({ application, apiBase }: { application: OrganizerApplication; apiBase: string }) {
  const status = application.verification_status;
  const details = [
    ["District", application.district],
    ["Categories", organizerCategories(application).map(categoryName).join(", ")],
    ["Phone", application.phone],
    ["Business address", application.address],
    ["Submitted", application.submitted_at && formatEventDate(application.submitted_at)],
    ["Reviewed", application.reviewed_at && formatEventDate(application.reviewed_at)],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="break-words text-xl font-semibold">{application.business_name}</h3>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${applicationStatusStyles[status]}`}>
          {applicationStatuses[status]}
        </span>
      </div>
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        {details.map(([label, value]) => value && (
          <div key={label}>
            <dt className="text-moss">{label}</dt>
            <dd className="break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {application.rejection_reason && (
        <div className="mt-4 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm text-danger">
          <p className="font-semibold">Rejection reason</p>
          <p className="mt-1 whitespace-pre-wrap break-words">{application.rejection_reason}</p>
        </div>
      )}
      <DocumentDownloads documents={application.documents} apiBase={apiBase} />
    </>
  );
}

export function OrganizerApplicationSection({ result, apiBase }: { result: ApplicationResponse | null; apiBase: string }) {
  return (
    <section id="verification" tabIndex={-1} aria-labelledby="organizer-application" className="min-w-0 scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 sm:p-6">
      <h2 id="organizer-application" className="text-lg font-semibold tracking-tight">Verification details</h2>
      {!result ? (
        <p role="alert" className="mt-3 text-sm text-danger">We couldn’t load your application. Refresh the page to try again.</p>
      ) : (
        <>
          {result.data ? (
            <div className="mt-4">
              <ApplicationSummary application={result.data} apiBase={apiBase} />
              {result.data.verification_status === "pending" && <p className="mt-4 text-sm text-moss">Your application is waiting for admin review.</p>}
            </div>
          ) : <p className="mt-2 text-sm text-moss">Provide your business details and proof to apply for verification.</p>}
          {(!result.data || result.data.verification_status === "rejected") && (
            <ApplicationForm application={result.data} districts={result.meta.districts} apiBase={apiBase} />
          )}
        </>
      )}
    </section>
  );
}

function queueHref(status: ApplicationStatus, page = 1) {
  return `/dashboard/admin?status=${status}&page=${page}`;
}

export async function OrganizerReviewSection({ filters, pendingCount }: {
  filters: Record<string, string | string[] | undefined>;
  pendingCount?: number;
}) {
  const status = typeof filters.status === "string" && Object.hasOwn(applicationStatuses, filters.status)
    ? filters.status as ApplicationStatus
    : "pending";
  const page = typeof filters.page === "string" && /^[1-9][0-9]{0,8}$/.test(filters.page) ? filters.page : "1";
  const result = await fetchAccountData<ReviewQueueResponse>(
    "admin/organizers",
    new URLSearchParams({ status, page }),
  ).catch(() => null);
  const apiBase = apiUrl("").href;

  return (
    <section aria-labelledby="organizer-review" className="mt-8 max-w-4xl">
      <h2 id="organizer-review" className="text-2xl font-semibold">Organizer applications</h2>
      {pendingCount !== undefined && <p className="mt-1 text-sm text-moss">{pendingCount} awaiting review</p>}
      <nav aria-label="Filter organizer applications" className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(applicationStatuses) as ApplicationStatus[]).map((filter) => (
          <Link
            key={filter}
            href={queueHref(filter)}
            aria-current={status === filter ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${status === filter ? "border-forest bg-brand text-white" : "border-line bg-surface hover:border-forest/50"}`}
          >
            {applicationStatuses[filter]}
          </Link>
        ))}
      </nav>
      {!result && <p role="alert" className="mt-4 text-sm text-danger">We couldn’t load the applications. Refresh the page to try again.</p>}
      {result?.data.length === 0 && <p className="mt-4 text-sm text-moss">No {status} applications.</p>}
      <div className="mt-4 space-y-4">
        {result?.data.map((application) => (
          <article key={application.id} className="rounded-[1.35rem] border border-line bg-surface p-5 sm:p-6">
            <ApplicationSummary application={application} apiBase={apiBase} />
            {status === "pending" && application.documents[0] && (
              <ReviewForm
                key={application.documents[0].id}
                path={`admin/organizers/${application.id}/status`}
                expected={{ document_id: application.documents[0].id }}
                apiBase={apiBase}
              />
            )}
          </article>
        ))}
      </div>
      {result && result.meta.total_pages > 1 && (
        <nav aria-label="Application pages" className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          {result.meta.page > 1 && <Link href={queueHref(status, result.meta.page - 1)} className="underline">Previous</Link>}
          <span>Page {result.meta.page} of {result.meta.total_pages}</span>
          {result.meta.page < result.meta.total_pages && <Link href={queueHref(status, result.meta.page + 1)} className="underline">Next</Link>}
        </nav>
      )}
    </section>
  );
}
