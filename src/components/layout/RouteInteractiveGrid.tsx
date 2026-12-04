"use client";

import { usePathname } from "next/navigation";
import InteractiveGrid from "@/components/projects/InteractiveGrid";

export default function RouteInteractiveGrid() {
  const pathname = usePathname();

  if (!pathname || pathname === "/" || pathname.startsWith("/studio") || pathname === "/labs" ||
      pathname === "/contact" || pathname.startsWith("/contact/")) {
    return null;
  }

  return <InteractiveGrid />;
}
