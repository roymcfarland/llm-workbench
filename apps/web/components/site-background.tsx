"use client";

import { usePathname } from "next/navigation";

import { CosmosField } from "@/components/landing/cosmos-field";

/**
 * The moving 2D field behind every page. It lives in the root layout, so it keeps
 * running across client navigations. The home page veils its own sections because
 * its hero shows the field at full strength.
 */
export function SiteBackground() {
  const pathname = usePathname();

  return (
    // lvh, not dvh: a phone's collapsing address bar must not resize (and so
    // reset) the canvas. Hidden in print because browsers do print canvases.
    <div
      aria-hidden="true"
      data-site-background
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh print:hidden"
    >
      <CosmosField />
      {pathname === "/" ? null : <div className="page-veil absolute inset-0" />}
    </div>
  );
}
