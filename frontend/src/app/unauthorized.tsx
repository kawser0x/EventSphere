import Link from "next/link";
import { StatusPage } from "@/components/layout/status-page";
import { organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";

export default function Unauthorized() {
  return (
    <StatusPage code={401} title="Sign in to continue" description="Sign in to your EventSphere account to open this page.">
      <Link href="/login" className={organizerSaveClass}>Sign in</Link>
      <Link href="/explore" className={organizerSecondaryClass}>Browse events</Link>
    </StatusPage>
  );
}
