"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function PendingBookingsRefresh() {
  const router = useRouter();

  useEffect(() => {
    function refreshVisibleBookings() {
      if (document.visibilityState === "visible") router.refresh();
    }

    const timer = window.setInterval(refreshVisibleBookings, 12000);
    document.addEventListener("visibilitychange", refreshVisibleBookings);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisibleBookings);
    };
  }, [router]);

  return null;
}
