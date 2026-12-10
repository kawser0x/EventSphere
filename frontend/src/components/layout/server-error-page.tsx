"use client";

import Link from "next/link";
import { useTransition } from "react";
import { organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";
import { StatusPage } from "./status-page";

export function ServerErrorPage({ retry }: { retry: () => void }) {
  const [retrying, startTransition] = useTransition();

  return (
    <StatusPage code={500} title="Something went wrong" description="We couldn’t load this page. Try again or return to the homepage.">
      <button type="button" className={organizerSaveClass} disabled={retrying} onClick={() => startTransition(retry)}>
        {retrying ? "Trying again…" : "Try again"}
      </button>
      <Link href="/" className={organizerSecondaryClass}>Go home</Link>
    </StatusPage>
  );
}
