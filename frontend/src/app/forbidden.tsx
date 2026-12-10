import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";
import { organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";

export default function Forbidden() {
  return (
    <StatusPage code={403} title="Access denied" description="This page is restricted to a different account role.">
      <Link href="/dashboard" className={organizerSaveClass}>Go to my dashboard</Link>
      <Link href="/" className={organizerSecondaryClass}>Go home</Link>
    </StatusPage>
  );
}
