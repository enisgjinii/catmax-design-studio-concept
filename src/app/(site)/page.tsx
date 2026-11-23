import { ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Collection } from "@/components/home/Collection";
import { HeroStage } from "@/components/home/HeroStage";
import { Counter, Magnetic, Parallax, Reveal, SplitLines, WordScrub } from "@/components/motion/Motion";
import { CtaBand, FaqList, PresetCard, SectionHead, Source } from "@/components/site/blocks";
import { ACCESSORIES } from "@/lib/catalog/accessories";
import { CABOODLES, ENCLOSURE_PRODUCTS } from "@/lib/catalog/products";
import { RATES } from "@/lib/catalog/rates";
import { CATMAX_CONTACT, SOURCE } from "@/lib/catalog/sources";
import { PRESETS } from "@/lib/config/defaults";
import { FAQ, PROCESS } from "@/lib/content";
import { formatAud } from "@/lib/units";

export default function Home() {
  const featuredAcc = ACCESSORIES.filter((a) => ["enclosure-catwalk", "spiral-post", "pethouse", "steps", "net-guard", "zip"].includes(a.id));
  return (
    <>
      <HeroStage />

      {/* Statement: words light up as you scroll */}
      <section className="container-page py-28 md:py-44" aria-label="Why a configurator">
        <WordScrub className="max-w-5xl text-[clamp(1.9rem,4.6vw,4rem)] font-semibold leading-[1.12] tracking-[-0.035em]">
          Every enclosure starts as a measurement. Turn it into a model you can walk around, resize, fill with climbing gear, and send to CATMAX as a precise brief.
        </WordScrub>
      </section>

      {/* Verified facts */}
      <section aria-label="About CATMAX" className="border-y border-border bg-surface">
        <dl className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { v: <><Counter to={30} suffix="+" /> years</>, l: "CATMAX describes itself as having over 30 years of experience.", s: SOURCE.home },
            { v: "Supplier & installer", l: "CATMAX both supplies and installs its enclosures.", s: SOURCE.home },
            { v: "Pre-stretched", l: "CLEARNET is heat-set and pre-stretched so it stays taut.", s: SOURCE.clearnet },
            { v: <><Counter to={10} suffix="-year" /> guarantee</>, l: "CATMAX states a guarantee against stretch, sag and UV deterioration.", s: SOURCE.clearnet },
          ].map((f, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <dt className="text-3xl font-semibold tracking-[-0.03em]">{f.v}</dt>
              <dd className="mt-2 text-sm text-ink-muted">{f.l} <Source href={f.s}>Source</Source></dd>
            </Reveal>
          ))}
        </dl>
      </section>

      <Collection products={ENCLOSURE_PRODUCTS} />

      {/* Bento */}
      <section className="container-page mt-28" aria-labelledby="bento-h">
        <SplitLines as="h2" className="display max-w-3xl text-[clamp(2.4rem,6vw,5rem)]">Everything a good brief needs, in one place.</SplitLines>
        <span id="bento-h" className="sr-only">Features</span>
        <Reveal stagger={0.12} className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-6">
          <article className="relative overflow-hidden rounded-[22px] bg-[#0f1713] text-white md:col-span-4 md:min-h-[460px]">
            <Parallax className="absolute inset-0"><Image src="/renders/gallery-backyard-top.jpg" alt="" fill sizes="(min-width:768px) 66vw, 100vw" className="object-cover opacity-80" /></Parallax>
            <div className="relative flex h-full min-h-[360px] flex-col justify-end bg-gradient-to-t from-black/75 to-transparent p-7 md:p-10">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Live 3D</p>
              <h3 className="mt-2 max-w-md text-3xl font-semibold tracking-[-0.03em]">Posts, rails and netting rebuild as you drag.</h3>
              <p className="mt-3 max-w-md text-white/75">Four different structures, a real sloped net roof to your gutter line, and a fine mesh that never shimmers.</p>
            </div>
          </article>
          <article className="rounded-[22px] bg-surface p-7 ring-1 ring-border md:col-span-2 md:p-8">
            <p className="eyebrow">Accessories</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">Fits, or tells you why not.</h3>
            <ul className="mt-5 divide-y divide-border text-sm">
              {featuredAcc.slice(0, 5).map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2.5"><span>{a.name.replace("Catmax ", "")}</span><span className="text-ink-muted">{a.category}</span></li>
              ))}
            </ul>
            <Link href="/accessories" className="btn btn-secondary btn-sm mt-6">All accessories <ArrowRight className="size-4" aria-hidden /></Link>
          </article>
          <article className="rounded-[22px] bg-surface p-7 ring-1 ring-border md:col-span-3 md:p-8">
            <p className="eyebrow">Real CATMAX data</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">Published sizes and prices, sourced.</h3>
            <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[320px] text-sm"><caption className="sr-only">Published Caboodle sizes and prices</caption><tbody className="divide-y divide-border">
              {Object.values(CABOODLES).map((c) => (
                <tr key={c.id}><th scope="row" className="py-2.5 pr-3 text-left font-medium">{c.name}</th><td className="py-2.5 tabular-nums text-ink-muted">{(c.lengthMm / 1000).toFixed(1)} × {(c.widthMm / 1000).toFixed(1)} × {(c.heightMm / 1000).toFixed(1)} m{c.dimensionStatus !== "published" ? " *" : ""}</td><td className="py-2.5 text-right tabular-nums">{formatAud(RATES[c.rateId].amountAud ?? 0)}</td></tr>
              ))}
            </tbody></table></div>
            <p className="mt-3 text-xs text-ink-muted">* Published as “40000 × 3000 × 1800 cm”; modelled as 4.0 m. GST status not stated by CATMAX.</p>
          </article>
          <article className="relative overflow-hidden rounded-[22px] bg-accent p-7 text-accent-ink md:col-span-3 md:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] opacity-75">Quote ready</p>
            <h3 className="mt-2 max-w-sm text-2xl font-semibold tracking-[-0.03em]">A summary and PDF CATMAX can act on.</h3>
            <p className="mt-3 max-w-sm opacity-85">Dimensions, accessory positions, pricing status and a 3D screenshot. Nothing is sent without CATMAX’s authorisation.</p>
            <Magnetic className="mt-6"><Link href="/configurator" className="btn bg-accent-ink text-accent hover:opacity-90">Try it</Link></Magnetic>
          </article>
        </Reveal>
      </section>

      {/* Process */}
      <section className="container-page mt-32 grid gap-12 lg:grid-cols-[1fr_1.4fr]" aria-labelledby="process-h">
        <div className="lg:sticky lg:top-32 lg:h-fit">
          <p className="eyebrow">How it works</p>
          <SplitLines as="h2" className="display mt-3 text-[clamp(2.4rem,5.4vw,4.4rem)]">From idea to a clear brief.</SplitLines>
          <span id="process-h" className="sr-only">How it works</span>
        </div>
        <ol className="space-y-5">
          {PROCESS.map((s) => (
            <Reveal as="li" key={s.n} className="rounded-[22px] border border-border bg-surface p-7 md:p-9">
              <span className="text-5xl font-semibold tracking-[-0.05em] text-accent">{s.n}</span>
              <h3 className="mt-5 text-2xl font-semibold tracking-[-0.025em]">{s.title}</h3>
              <p className="mt-2 max-w-lg text-ink-muted">{s.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Featured */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Featured configurations" title="Start from a design that already works." lede="Each opens in the live configurator, ready to resize and customise." />
        <Reveal stagger={0.12} className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PRESETS.filter((p) => p.id !== "patio-alfresco").map((p) => <PresetCard key={p.id} p={p} />)}
        </Reveal>
      </section>

      {/* Installation */}
      <section className="container-page mt-32 grid gap-10 rounded-[28px] border border-border bg-surface p-7 md:p-14 lg:grid-cols-2">
        <SectionHead eyebrow="Installation & consultation" title="Designed on screen, confirmed by people." lede="CATMAX designs and installs custom enclosures and asks for a few measurements and photos first. This concept helps you arrive with a clear brief. It does not replace the consultation." />
        <div className="space-y-4 text-sm">
          <p className="rounded-xl bg-surface-2 p-5"><strong>CATMAX’s own process.</strong> Request a free information kit or arrange an appointment on <a className="text-accent underline underline-offset-4" href={SOURCE.home} target="_blank" rel="noopener noreferrer">catmax.com.au</a>, or call {CATMAX_CONTACT.phone}.</p>
          <p className="text-ink-muted">CATMAX lists service across Sydney, Brisbane, Melbourne and Perth areas. Availability for your postcode is theirs to confirm.</p>
          <p className="flex gap-2 text-ink-muted"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />As published by CATMAX.</p>
          <Link href="/faq" className="btn btn-secondary btn-sm">Read the FAQ</Link>
        </div>
      </section>

      <section className="container-page mt-32 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <SectionHead eyebrow="FAQ" title="Quick answers." lede={<>More on the <Link href="/faq" className="text-accent underline underline-offset-4">FAQ page</Link>.</>} />
        <FaqList items={[FAQ[0], FAQ[3], FAQ[7], FAQ[9]]} />
      </section>

      <CtaBand title="Ready to see your enclosure?" body="Open the configurator, shape it to your space and build a request you can take to CATMAX." secondary={{ href: "/demo", label: "Client demo" }} />
    </>
  );
}
