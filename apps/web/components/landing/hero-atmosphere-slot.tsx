"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";

function HeroPlaceholder() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 min-h-[min(100dvh,56rem)] w-full landing-mesh opacity-70"
    />
  );
}

const CosmosField = dynamic(
  () =>
    import("@/components/landing/cosmos-field").then((m) => m.CosmosField),
  { ssr: false, loading: HeroPlaceholder },
);

const HeroAtmosphere = dynamic(
  () =>
    import("@/components/landing/hero-atmosphere").then((m) => m.HeroAtmosphere),
  { ssr: false, loading: HeroPlaceholder },
);

type HeroSceneBoundaryProps = {
  children: ReactNode;
  fallback: ReactNode;
};

/**
 * The 3D scene throws when the browser cannot create a WebGL context. Without
 * this boundary the error reaches `global-error.tsx` and replaces the whole page.
 */
class HeroSceneBoundary extends Component<
  HeroSceneBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Parked: no page imports this. `SiteBackground` shows the 2D field on every page
 * (see the owner decision in ROADMAP.md). Rendering this slot in the home hero
 * brings the 3D scene back.
 */
type HeroAtmosphereSlotProps = {
  className?: string;
};

export function HeroAtmosphereSlot({ className }: HeroAtmosphereSlotProps) {
  const [reducedMotion, setReducedMotion] = useState<boolean | null>(null);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  if (reducedMotion === null) return <HeroPlaceholder />;
  return reducedMotion ? (
    <CosmosField className={className} />
  ) : (
    <HeroSceneBoundary fallback={<CosmosField className={className} />}>
      <HeroAtmosphere className={className} />
    </HeroSceneBoundary>
  );
}
