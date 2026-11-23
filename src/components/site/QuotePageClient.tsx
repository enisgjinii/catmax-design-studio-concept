"use client";

import Link from "next/link";
import { useEffect } from "react";
import { QuoteFlow } from "@/components/configurator/QuoteFlow";
import { useConfigurator } from "@/lib/store/configurator-store";
import { useDerived } from "@/lib/store/derive";

export function QuotePageClient() {
  const config = useConfigurator((s) => s.config);
  const hydrated = useConfigurator((s) => s.hydrated);
  const hydrate = useConfigurator((s) => s.hydrate);
  useEffect(() => hydrate(window.location.search), [hydrate]);
  const derived = useDerived(config);
  if (!hydrated) return <div className="skeleton h-96 rounded-lg" aria-hidden />;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
      <aside className="h-fit rounded-lg border border-border bg-surface p-5">
        <p className="eyebrow">Your current design</p>
        <h2 className="mt-1 text-lg font-semibold">{config.name}</h2>
        <p className="mt-1 text-sm text-ink-muted">{(derived.model.dims.widthMm / 1000).toFixed(2)} × {(derived.model.dims.depthMm / 1000).toFixed(2)} × {(derived.model.dims.heightMm / 1000).toFixed(2)} m · {config.accessories.length} accessor{config.accessories.length === 1 ? "y" : "ies"}</p>
        <p className="mt-3 font-medium">{derived.quote.headline}</p>
        <Link href="/configurator" className="btn btn-secondary btn-sm mt-4">Edit in the configurator</Link>
      </aside>
      <div className="rounded-lg border border-border bg-surface p-6"><QuoteFlow config={config} derived={derived} /></div>
    </div>
  );
}
