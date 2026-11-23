import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Source } from "@/components/site/blocks";
import { ACCESSORIES, type AccessoryDef } from "@/lib/catalog/accessories";
import { KIND_LABEL } from "@/lib/catalog/products";
import { RATES } from "@/lib/catalog/rates";
import { formatAud } from "@/lib/units";

export const metadata: Metadata = { title: "Accessories", description: "Catwalks, steps, ramps, spiral posts, pethouses, net guard, zips, tunnel and shade cover, with compatibility and published prices." };

const PRICE_IDS: Record<string, string[]> = {
  "enclosure-catwalk": ["catwalk-800", "catwalk-1600", "catwalk-2000", "catwalk-3200"],
  "caboodle-catwalk": ["caboodle-catwalk"],
  steps: ["step"],
  ramp: ["ramp"],
  "spiral-post": ["spiral-mini", "spiral-maxi"],
  pethouse: ["pethouse-3tier", "pethouse-extra-tier"],
  "net-guard": ["net-guard"],
  zip: ["zip"],
  tunnel: ["tunnel"],
  "shade-cover": ["shade-cover"],
};

function Prices({ a }: { a: AccessoryDef }) {
  return (
    <ul className="space-y-1 text-sm">
      {PRICE_IDS[a.id].map((id) => {
        const r = RATES[id];
        return (
          <li key={id} className="flex justify-between gap-3">
            <span className="text-ink-muted">{r.label}</span>
            <span className="shrink-0 tabular-nums">{r.amountAud === null ? <span className="text-warn">Quote required</span> : <>{formatAud(r.amountAud)}{r.unit === "per-metre" ? "/m" : r.unit === "per-tier" ? "/tier" : ""}{r.freight === "plus-freight" ? " + freight" : ""}{r.confidence === "published-average" ? " avg" : ""}</>}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function AccessoriesPage() {
  const cats = [...new Set(ACCESSORIES.map((a) => a.category))];
  return (
    <>
      <PageHeader eyebrow="Accessories" title="Everything your cat can climb, nap on and cross." lede="CATMAX’s own accessory range, with compatibility rules the configurator enforces. Prices are those listed on catmax.com.au on 22 Nov 2026; GST treatment is not stated.">
        <Link href="/configurator" className="btn btn-primary">Add accessories in 3D</Link>
      </PageHeader>
      <div className="container-page mt-12 space-y-14">
        {cats.map((c) => (
          <section key={c} aria-labelledby={`cat-${c}`}>
            <h2 id={`cat-${c}`} className="eyebrow">{c}</h2>
            <ul className="mt-4 grid gap-5 md:grid-cols-2">
              {ACCESSORIES.filter((a) => a.category === c).map((a) => (
                <li key={a.id} className="flex flex-col rounded-lg border border-border bg-surface p-5" data-testid={`accessory-${a.id}`}>
                  <h3 className="text-lg font-semibold">{a.name}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{a.description}</p>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Works with</dt><dd className="mt-1 flex flex-wrap gap-1.5">{a.kinds.map((k) => <span key={k} className="chip">{KIND_LABEL[k]}</span>)}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Compatibility</dt><dd className="mt-1 text-ink-muted">{a.compatibility}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Published pricing</dt><dd className="mt-1"><Prices a={a} /></dd></div>
                    <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">What CATMAX publishes</dt><dd className="mt-1 text-ink-muted">{a.published}</dd></div>
                  </dl>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Link href={`/configurator?kind=${a.kinds[0]}`} className="btn btn-secondary btn-sm">Try in the configurator</Link>
                    <Source href={a.source}>CATMAX page</Source>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
