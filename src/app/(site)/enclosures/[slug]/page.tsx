import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, EnclosureCard, FaqList, Render, SectionHead, Source } from "@/components/site/blocks";
import { accessoriesForKind } from "@/lib/catalog/accessories";
import { CABOODLES, ENCLOSURE_PRODUCTS, productBySlug } from "@/lib/catalog/products";
import { RATES } from "@/lib/catalog/rates";
import { DEMO_CONSTRAINTS } from "@/lib/config/constraints";
import { formatAud, formatMm } from "@/lib/units";

export function generateStaticParams() {
  return ENCLOSURE_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/enclosures/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  return p ? { title: p.name, description: p.summary } : {};
}

export default async function ProductPage({ params }: PageProps<"/enclosures/[slug]">) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();
  const accessories = accessoriesForKind(p.kind);
  const related = p.related.map((s) => productBySlug(s)!).filter(Boolean);
  const constraints = p.kind !== "caboodle" ? DEMO_CONSTRAINTS[p.kind] : null;

  return (
    <>
      <section className="border-b border-border">
        <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-ink-muted"><Link href="/enclosures" className="hover:underline">Enclosures</Link> <span aria-hidden>/</span> <span aria-current="page">{p.name}</span></nav>
            <h1 className="display mt-4 text-[2.6rem] md:text-6xl">{p.name}</h1>
            <p className="mt-3 text-xl text-accent">{p.tagline}</p>
            <p className="prose-calm mt-5">{p.summary}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/configurator?kind=${p.kind}`} className="btn btn-primary btn-lg" data-testid="product-configure">Configure this enclosure</Link>
              <Link href={`/configurator?kind=${p.kind}`} className="btn btn-secondary btn-lg">Request a quote</Link>
            </div>
          </div>
          <Render src={p.heroRender} alt={`3D render of the ${p.name}`} caption={`${p.name}: independent demo render`} priority />
        </div>
      </section>

      <section className="container-page mt-16 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="eyebrow">Verified by CATMAX’s website</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {p.verified.map((v) => <li key={v} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{v}</li>)}
          </ul>
          <p className="mt-4"><Source href={p.officialUrl}>Official CATMAX page</Source></p>
        </div>
        <div>
          <h2 className="eyebrow" style={{ color: "var(--clay)" }}>Concept assumptions</h2>
          <ul className="mt-4 space-y-3 text-sm text-ink-muted">
            {p.concept.map((v) => <li key={v} className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" aria-hidden />{v}</li>)}
          </ul>
        </div>
      </section>

      <section className="container-page mt-16">
        <SectionHead eyebrow="Specifications" title={p.kind === "caboodle" ? "Published sizes and prices" : "Size, as modelled in this concept"} />
        {p.kind === "caboodle" ? (
          <>
            <div className="mt-6 overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[560px] text-left text-sm" data-testid="caboodle-table">
                <caption className="sr-only">Caboodle variants</caption>
                <thead className="bg-surface-2 text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-3">Size</th><th className="px-4 py-3">Length</th><th className="px-4 py-3">Width</th><th className="px-4 py-3">Height</th><th className="px-4 py-3">Catwalk kit</th><th className="px-4 py-3 text-right">Listed price</th></tr></thead>
                <tbody className="divide-y divide-border bg-surface">
                  {Object.values(CABOODLES).map((c) => (
                    <tr key={c.id}><th scope="row" className="px-4 py-3 font-medium">{c.name}</th><td className="px-4 py-3 tabular-nums">{formatMm(c.lengthMm)}</td><td className="px-4 py-3 tabular-nums">{formatMm(c.widthMm)}</td><td className="px-4 py-3 tabular-nums">{formatMm(c.heightMm)}</td><td className="px-4 py-3">{c.catwalkKit ? `${c.catwalkKit} × 2 m` : "None listed"}</td><td className="px-4 py-3 text-right tabular-nums">{formatAud(RATES[c.rateId].amountAud ?? 0)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 max-w-3xl text-xs text-ink-muted">{CABOODLES.super.dimensionNote} GST treatment is not stated by CATMAX. Prices read 22 Nov 2026 from <Source href="https://catmax.com.au/product-category/catmax-caboodles/">catmax.com.au</Source>.</p>
          </>
        ) : constraints ? (
          <>
            <div className="mt-6 overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[420px] text-left text-sm">
                <caption className="sr-only">Demo dimension ranges</caption>
                <thead className="bg-surface-2 text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-3">Dimension</th><th className="px-4 py-3">Demo range</th><th className="px-4 py-3">Status</th></tr></thead>
                <tbody className="divide-y divide-border bg-surface">
                  {[["Width", constraints.width], ["Depth", constraints.depth], [p.kind === "balcony" ? "Height to soffit" : p.kind === "patio" ? "Height under veranda" : "Height at outer edge", constraints.height]].map(([l, r]) => (
                    <tr key={l as string}><th scope="row" className="px-4 py-3 font-medium">{l as string}</th><td className="px-4 py-3 tabular-nums">{formatMm((r as typeof constraints.width).min)} – {formatMm((r as typeof constraints.width).max)}</td><td className="px-4 py-3"><span className="chip" data-tone="concept">Illustrative demo range</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-ink-muted">CATMAX has not published engineering limits for custom enclosures. Custom enclosures are individually quoted.</p>
          </>
        ) : null}
      </section>

      <section className="container-page mt-16">
        <SectionHead eyebrow="Compatible accessories" title="What you can add in the configurator." />
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accessories.map((a) => (
            <li key={a.id} className="rounded-lg border border-border bg-surface p-4">
              <p className="font-medium">{a.name}</p>
              <p className="mt-1 text-xs text-ink-muted">{a.compatibility}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-16 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHead eyebrow={p.kind === "caboodle" ? "Assembly" : "Installation"} title={p.kind === "caboodle" ? "Set up in a weekend." : "Installed by CATMAX."} lede={p.installation} />
          <ul className="mt-5 flex flex-wrap gap-1.5">{p.suits.map((s) => <li key={s} className="chip">{s}</li>)}</ul>
        </div>
        <FaqList items={p.faq.map((f) => ({ ...f, topic: "Choosing" as const }))} defaultOpen="q0" />
      </section>

      <section className="container-page mt-20">
        <h2 className="text-lg font-semibold">Related enclosures</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">{related.map((r) => <EnclosureCard key={r.slug} p={r} />)}</div>
      </section>

      <CtaBand title={`Configure your ${p.kind === "caboodle" ? "Caboodle" : "enclosure"}.`} body="Resize it, add accessories and see the pricing status before you ask CATMAX for a quote." primary={{ href: `/configurator?kind=${p.kind}`, label: "Open the configurator" }} />
      <p className="container-page mt-4 text-center text-xs text-ink-faint"><ArrowRight className="mr-1 inline size-3" aria-hidden />Independent concept. Not an official CATMAX product page.</p>
    </>
  );
}
