import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";
import { organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";

export default function NotFound() {
  return (
    <StatusPage code={404} title="Page not found" description="The address may be incorrect or the page may have moved.">
      <Link href="/explore" className={organizerSaveClass}>Browse events</Link>
      <Link href="/" className={organizerSecondaryClass}>Go home</Link>
    </StatusPage>
  );
}
