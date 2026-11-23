import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { CtaBand, EnclosureCard, FaqList, PresetCard, Render, SectionHead, Source } from "@/components/site/blocks";
import { ACCESSORIES } from "@/lib/catalog/accessories";
import { CABOODLES, ENCLOSURE_PRODUCTS } from "@/lib/catalog/products";
import { RATES } from "@/lib/catalog/rates";
import { CATMAX_CONTACT, SOURCE } from "@/lib/catalog/sources";
import { PRESETS } from "@/lib/config/defaults";
import { FAQ, PROCESS, VERIFIED_FACTS } from "@/lib/content";
import { formatAud } from "@/lib/units";

export default function Home() {
  const featuredAcc = ACCESSORIES.filter((a) => ["enclosure-catwalk", "spiral-post", "pethouse", "steps", "net-guard", "zip"].includes(a.id));
  return (
    <>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="container-page grid items-center gap-10 py-12 md:py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div>
            <p className="eyebrow rise">Independent concept for CATMAX</p>
            <h1 className="display rise mt-4 text-[3rem] sm:text-6xl lg:text-[4.4rem]" style={{ animationDelay: "60ms" }}>
              Design the outdoor space your cat deserves.
            </h1>
            <p className="rise prose-calm mt-6 text-lg" style={{ animationDelay: "120ms" }}>
              Shape a CLEARNET enclosure or a freestanding Caboodle in 3D, place catwalks and climbing gear where they actually fit, then send CATMAX a clear, detailed quote request.
            </p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "180ms" }}>
              <Link href="/configurator" className="btn btn-primary btn-lg" data-testid="hero-design">Design Your Enclosure</Link>
              <Link href="/enclosures" className="btn btn-secondary btn-lg" data-testid="hero-explore">Explore Enclosures</Link>
            </div>
            <p className="rise mt-6 text-sm text-ink-muted" style={{ animationDelay: "240ms" }}>No account. Nothing is sent to CATMAX from this concept.</p>
          </div>
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <Render src="/renders/backyard.jpg" alt="3D render of a backyard CLEARNET enclosure attached to a house, with catwalks and a spiral post inside" caption="Backyard enclosure, rendered live from the configurator" priority sizes="(min-width: 1024px) 55vw, 100vw" />
          </div>
        </div>
      </section>

      {/* Verified facts */}
      <section aria-label="About CATMAX" className="border-b border-border bg-surface">
        <dl className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {VERIFIED_FACTS.map((f) => (
            <div key={f.value}>
              <dt className="display text-3xl">{f.value}</dt>
              <dd className="mt-1 text-sm text-ink-muted">{f.label}. <Source href={f.source}>Source</Source></dd>
            </div>
          ))}
        </dl>
      </section>

      {/* CLEARNET */}
      <section className="container-page mt-24 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHead eyebrow="CLEARNET" title="A barrier your cat can see past, and your garden barely notices." lede="CATMAX’s CLEARNET is a knotted, pre-stretched, low-visibility netting. Every roll is heated and uniformly stretched so it holds its shape instead of sagging, which is why the concept renders it as a fine, near-invisible mesh." />
          <ul className="mt-6 space-y-3 text-sm">
            {["Soft and strong, designed to avoid entangling cats", "Fits side awnings, garden enclosures, veranda sections and catteries", "Supplied and installed by CATMAX"].map((t) => (
              <li key={t} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t}</li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-muted">As published by CATMAX. <Source href={SOURCE.clearnet}>catmax.com.au/clearnet-cat-netting</Source></p>
        </div>
        <Render src="/renders/gallery-backyard-top.jpg" alt="Top-down 3D view of a netted backyard enclosure" caption="Top view: netted roof from gutter line to outer posts" />
      </section>

      {/* Collection */}
      <section className="container-page mt-24" id="collection">
        <SectionHead eyebrow="The collection" title="Four ways to give your cat the outdoors." lede="Each type is built from different structure in the 3D model: a sloped net roof against the gutter, a veranda with netted sides, a slab-to-soffit balcony, or a freestanding pitched frame." />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ENCLOSURE_PRODUCTS.map((p) => <EnclosureCard key={p.slug} p={p} />)}
        </div>
      </section>

      {/* Process */}
      <section className="container-page mt-24" aria-labelledby="process-h">
        <SectionHead eyebrow="How it works" title={<span id="process-h">From idea to a clear brief in four steps.</span>} />
        <ol className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((s) => (
            <li key={s.n} className="bg-surface p-6">
              <span className="display text-4xl text-accent">{s.n}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Caboodle pricing & accessories */}
      <section className="container-page mt-24 grid gap-12 lg:grid-cols-2">
        <div className="min-w-0">
          <SectionHead eyebrow="Caboodle" title="Freestanding, in kit form." lede="CATMAX lists four Caboodle sizes. These are the published dimensions and prices the configurator uses." />
          <div className="mt-6 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-left text-sm">
              <caption className="sr-only">Published Caboodle sizes and prices</caption>
              <thead className="bg-surface-2 text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-2.5 font-semibold">Size</th><th className="px-4 py-2.5 font-semibold">L × W × H</th><th className="px-4 py-2.5 text-right font-semibold">Listed price</th></tr></thead>
              <tbody className="divide-y divide-border bg-surface">
                {Object.values(CABOODLES).map((c) => (
                  <tr key={c.id}><th scope="row" className="px-4 py-3 font-medium">{c.name}</th><td className="px-4 py-3 tabular-nums text-ink-muted">{(c.lengthMm / 1000).toFixed(1)} × {(c.widthMm / 1000).toFixed(1)} × {(c.heightMm / 1000).toFixed(1)} m{c.dimensionStatus !== "published" ? " *" : ""}</td><td className="px-4 py-3 text-right tabular-nums">{formatAud(RATES[c.rateId].amountAud ?? 0)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-muted">* Published as “40000 × 3000 × 1800 cm”, which appears to be a typo. Modelled as 4.0 m. GST treatment is not stated by CATMAX. <Source href="https://catmax.com.au/product-category/catmax-caboodles/">Source</Source></p>
        </div>
        <div className="min-w-0">
          <SectionHead eyebrow="Accessories" title="Enrichment that actually fits." lede="Catwalks, steps, spiral posts and pethouses use CATMAX’s product names, sizes and prices where published." />
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {featuredAcc.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-4 py-3">
                <span><span className="font-medium">{a.name}</span><span className="block text-xs text-ink-muted">{a.category}</span></span>
                <span className="shrink-0 text-sm tabular-nums text-ink-muted">{a.id === "zip" ? "Quote" : a.id === "net-guard" ? "$36.30/m avg" : a.id === "steps" ? "$70 each" : a.id === "pethouse" ? "$475 + freight" : a.id === "spiral-post" ? "from $176 + freight" : "from $128"}</span>
              </li>
            ))}
          </ul>
          <Link href="/accessories" className="btn btn-secondary btn-sm mt-5">All accessories <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </section>

      {/* Featured configurations */}
      <section className="container-page mt-24">
        <SectionHead eyebrow="Featured configurations" title="Start from a design that already works." lede="Each opens in the live configurator, ready to resize and customise." />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PRESETS.filter((p) => p.id !== "patio-alfresco").map((p) => <PresetCard key={p.id} p={p} />)}
        </div>
      </section>

      {/* Installation */}
      <section className="container-page mt-24 grid gap-10 rounded-lg border border-border bg-surface p-6 md:p-12 lg:grid-cols-2">
        <SectionHead eyebrow="Installation & consultation" title="Designed on screen, confirmed by people." lede="CATMAX designs and installs custom enclosures and asks for a few measurements and photos first. This concept helps you arrive with a clear brief. It does not replace the consultation." />
        <div className="space-y-4 text-sm">
          <p className="rounded-md bg-surface-2 p-4"><strong>CATMAX’s own process.</strong> Request a free information kit or arrange an appointment on <a className="text-accent underline underline-offset-4" href={SOURCE.home} target="_blank" rel="noopener noreferrer">catmax.com.au</a>, or call {CATMAX_CONTACT.phone}.</p>
          <p className="text-ink-muted">CATMAX lists service across Sydney, Brisbane, Melbourne and Perth areas. Availability for your postcode is theirs to confirm.</p>
          <Link href="/faq" className="btn btn-secondary btn-sm">Read the FAQ</Link>
        </div>
      </section>

      {/* FAQ preview */}
      <section className="container-page mt-24 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <SectionHead eyebrow="FAQ" title="Quick answers." lede={<>More on the <Link href="/faq" className="text-accent underline underline-offset-4">FAQ page</Link>.</>} />
        <FaqList items={[FAQ[0], FAQ[3], FAQ[7], FAQ[9]]} />
      </section>

      <CtaBand title="Ready to see your enclosure?" body="Open the configurator, shape it to your space and build a request you can take to CATMAX." secondary={{ href: "/demo", label: "Client demo" }} />
    </>
  );
}
