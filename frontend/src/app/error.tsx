"use client";

import { ServerErrorPage } from "@/components/layout/server-error-page";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return <ServerErrorPage retry={retry} />;
}
