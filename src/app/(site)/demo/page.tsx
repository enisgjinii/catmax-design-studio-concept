import { Check, Circle, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SectionHead } from "@/components/site/blocks";
import { PRESETS } from "@/lib/config/defaults";
import { formatMm } from "@/lib/units";

export const metadata: Metadata = { title: "Client demo", description: "A short walkthrough of the independent 3D enclosure configurator concept prepared for CATMAX by ANEN Builds." };

const BENEFITS = [
  { t: "See it before you buy", b: "Customers watch their own width, depth and gutter height change a real model: posts, rails, netting and doors, not a picture of a box." },
  { t: "Accessories that actually fit", b: "Catwalks, steps, ramps, spiral posts and pethouses snap to valid positions and explain why a spot is blocked." },
  { t: "A better brief for your team", b: "Every request arrives with dimensions, selected products, positions and a PDF, ready for a consultation instead of a first guess." },
  { t: "Honest about price", b: "Published prices are used where CATMAX lists them. Custom enclosures show “Custom quote required”, never an invented total." },
];

const IMPLEMENTED = [
  "Four environments with different structure: backyard (sloped net roof to the gutter), patio, balcony, freestanding Caboodle",
  "Live parametric rebuild: posts, rails, rafters, net panels, doors, dimension labels, camera framing",
  "Accessory system with slots, collision and headroom checks, snap points and quantity controls",
  "CATMAX’s published Caboodle sizes, accessory names, sizes and prices, with sources",
  "Undo / redo, local saves, duplicate, versioned share links, JSON export, corrupted-data recovery",
  "Validated quote request form, preview and PDF design summary with 3D screenshot",
  "Mobile layout with bottom sheet and touch orbit; plan-view fallback when WebGL is unavailable",
];
const NEEDS_CATMAX = [
  "Engineering limits and real dimension ranges for custom enclosures",
  "Custom enclosure pricing: base, material, installation, travel and dimension bands",
  "Confirmation of Caboodle dimensions (the Super-Caboodle length and the cm/mm labelling) and GST treatment",
  "Real product imagery, accessory 3D models and finish / net colour availability",
  "Authorisation and an endpoint to send quote requests to CATMAX’s CRM or inbox",
  "Review of claims, terminology and any approval or compliance wording",
];

export default function DemoPage() {
  const show = ["backyard-family-run", "balcony-lounge", "caboodle-maxi-garden"].map((id) => PRESETS.find((p) => p.id === id)!);
  return (
    <>
      <section className="border-b border-border">
        <div className="container-page py-14 md:py-20">
          <p className="eyebrow">Client demo · prepared for CATMAX</p>
          <h1 className="display mt-4 max-w-4xl text-[2.7rem] md:text-7xl">An interactive 3D enclosure designer, built around your products.</h1>
          <p className="prose-calm mt-6 text-lg">Customers shape a CLEARNET enclosure or Caboodle in 3D, add accessories and send a precise quote request. This is an independent concept by ANEN Builds: not endorsed by or connected to CATMAX’s systems.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/configurator" className="btn btn-primary btn-lg" data-testid="demo-open">Open the live 3D configurator</Link>
            <Link href="#examples" className="btn btn-secondary btn-lg">Jump to examples</Link>
          </div>
        </div>
      </section>

      <section id="examples" className="container-page mt-16" aria-labelledby="ex-h">
        <SectionHead eyebrow="Three starting points" title={<span id="ex-h">Open any of these live.</span>} lede="Each loads a fully editable design. Drag the sliders, add a catwalk, switch views." />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {show.map((p) => (
            <article key={p.id} className="overflow-hidden rounded-lg border border-border bg-surface">
              <Image src={p.image} alt={`${p.title} render`} width={1600} height={1000} sizes="(min-width:768px) 33vw, 100vw" className="aspect-[16/10] w-full object-cover" />
              <div className="p-5">
                <h3 className="font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm tabular-nums text-ink-muted">{formatMm(p.config.widthMm)} × {formatMm(p.config.depthMm)} × {formatMm(p.config.heightMm)}</p>
                <p className="mt-2 text-sm text-ink-muted">{p.blurb}</p>
                <Link href={`/configurator?preset=${p.id}`} className="btn btn-primary btn-sm mt-4" data-testid={`demo-${p.id}`}>Open live</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container-page mt-20">
        <SectionHead eyebrow="Why it matters" title="What customers and your team get." />
        <ul className="mt-8 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          {BENEFITS.map((b) => <li key={b.t} className="bg-surface p-6"><h3 className="font-semibold">{b.t}</h3><p className="mt-2 text-sm text-ink-muted">{b.b}</p></li>)}
        </ul>
      </section>

      <section className="container-page mt-20 grid gap-10 lg:grid-cols-2">
        <div>
          <SectionHead eyebrow="Quote workflow" title="From design to a request, in one place." />
          <ol className="mt-6 space-y-4 text-sm">
            {["Configure and review the design, with live validation of problems", "See pricing status: published prices summed, everything else “Quote required”", "Enter details with validated Australian phone, state and postcode", "Add reference photos (kept on the device) and acknowledge the demo terms", "Preview the summary; download a PDF or JSON. Nothing is sent without CATMAX’s authorisation"].map((s, i) => (
              <li key={s} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </div>
        <div className="rounded-lg border border-border bg-surface p-6">
          <p className="flex items-center gap-2 font-semibold"><Smartphone className="size-5 text-accent" aria-hidden />Built for phones too</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            {["The 3D view takes the screen; controls live in a bottom sheet", "Touch orbit, pinch-zoom and two-finger pan, without scrolling the page", "Comfortable 44 px targets and safe-area padding", "Your design is preserved as you move between panels and pages"].map((t) => <li key={t} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t}</li>)}
          </ul>
        </div>
      </section>

      <section className="container-page mt-20" aria-labelledby="scope-h">
        <SectionHead eyebrow="Scope, honestly" title={<span id="scope-h">What’s built, and what needs CATMAX.</span>} />
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-6">
            <h3 className="font-semibold">Implemented in this demo</h3>
            <ul className="mt-4 space-y-3 text-sm">{IMPLEMENTED.map((t) => <li key={t} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{t}</li>)}</ul>
          </div>
          <div className="rounded-lg border border-border bg-surface p-6">
            <h3 className="font-semibold">Needs CATMAX input or approval</h3>
            <ul className="mt-4 space-y-3 text-sm text-ink-muted">{NEEDS_CATMAX.map((t) => <li key={t} className="flex gap-3"><Circle className="mt-1 size-3.5 shrink-0 text-clay" aria-hidden />{t}</li>)}</ul>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-sm text-ink-muted">Independent concept prepared by ANEN Builds. CATMAX and CLEARNET are CATMAX’s names. Published facts are sourced from catmax.com.au (read 22 Nov 2026) and linked where used. The 3D view is a visualisation and implies no structural approval.</p>
      </section>
    </>
  );
}
