"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OfferExpiry({ endsAt }: { endsAt: string }) {
  const router = useRouter();

  useEffect(() => {
    const deadline = Date.parse(endsAt);
    let timer: ReturnType<typeof setTimeout>;
    let refreshed = false;

    function check() {
      clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        if (!refreshed) {
          refreshed = true;
          router.refresh();
        }
        return;
      }
      // Browsers cap setTimeout at a signed 32-bit interval.
      timer = setTimeout(check, Math.min(remaining, 2_147_483_647));
    }

    check();
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [endsAt, router]);

  return null;
}
