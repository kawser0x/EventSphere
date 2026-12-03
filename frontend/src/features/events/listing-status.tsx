import { managedStatuses, type ManagedEventStatus } from "./management";

export function ListingStatus({ status }: { status: ManagedEventStatus }) {
  const { label, style } = managedStatuses[status];
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${style}`}>{label}</span>;
}
