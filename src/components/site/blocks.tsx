import { ArrowRight, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Accordion as A } from "radix-ui";
import { ChevronDown } from "lucide-react";
import type { EnclosureProduct } from "@/lib/catalog/products";
import type { Preset } from "@/lib/config/defaults";
import type { FaqItem } from "@/lib/content";
import { Reveal, SplitLines } from "@/components/motion/Motion";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, lede, children }: { eyebrow?: string; title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-border">
      <div className="container-page py-16 md:py-24">
        {eyebrow && <Reveal><p className="eyebrow">{eyebrow}</p></Reveal>}
        <SplitLines as="h1" onLoad className="display mt-3 max-w-4xl text-[clamp(2.6rem,6.6vw,5.6rem)]">{title}</SplitLines>
        {lede && <Reveal delay={0.25}><p className="prose-calm mt-6 text-lg md:text-xl">{lede}</p></Reveal>}
        {children && <Reveal delay={0.35} className="mt-8 flex flex-wrap gap-3">{children}</Reveal>}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, lede, className }: { eyebrow?: string; title: ReactNode; lede?: ReactNode; className?: string }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {typeof title === "string" ? (
        <SplitLines as="h2" className="display mt-2 text-[clamp(2.2rem,5vw,4rem)]">{title}</SplitLines>
      ) : (
        <h2 className="display mt-2 text-[clamp(2.2rem,5vw,4rem)]">{title}</h2>
      )}
      {lede && <Reveal delay={0.15}><p className="prose-calm mt-4">{lede}</p></Reveal>}
    </div>
  );
}

export function Render({ src, alt, caption, priority, className, sizes }: { src: string; alt: string; caption?: string; priority?: boolean; className?: string; sizes?: string }) {
  return (
    <figure className={cn("overflow-hidden rounded-lg border border-border bg-surface-2", className)}>
      <Image src={src} alt={alt} width={1600} height={1000} priority={priority} sizes={sizes ?? "(min-width: 1024px) 50vw, 100vw"} className="h-auto w-full" />
      <figcaption className="flex items-center justify-between gap-3 border-t border-border bg-surface px-3 py-2 text-xs text-ink-muted">
        <span>{caption ?? alt}</span>
        <span className="chip shrink-0" data-tone="concept">Demo render</span>
      </figcaption>
    </figure>
  );
}

export function EnclosureCard({ p }: { p: EnclosureProduct }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-strong" data-testid={`enclosure-card-${p.slug}`}>
      <Link href={`/enclosures/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-surface-2" aria-label={`${p.name}: details`}>
        <Image src={p.heroRender} alt="" width={1600} height={1000} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
        <span className="chip absolute left-3 top-3 bg-surface/95" data-tone="concept">Demo render</span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold leading-snug">{p.name}</h3>
        <p className="mt-1 text-sm text-ink-muted">{p.tagline}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">{p.suits.slice(0, 3).map((s) => <li key={s} className="chip">{s}</li>)}</ul>
        <div className="mt-5 flex flex-wrap gap-2 pt-1">
          <Link href={`/configurator?kind=${p.kind}`} className="btn btn-primary btn-sm" data-testid={`configure-${p.slug}`}>Configure <ArrowRight className="size-4" aria-hidden /></Link>
          <Link href={`/enclosures/${p.slug}`} className="btn btn-secondary btn-sm">Details</Link>
        </div>
      </div>
    </article>
  );
}

export function PresetCard({ p }: { p: Preset }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface" data-testid={`preset-${p.id}`}>
      <Link href={`/configurator?preset=${p.id}`} className="block aspect-[16/10] overflow-hidden bg-surface-2" aria-label={`Open ${p.title} in the configurator`}>
        <Image src={p.image} alt="" width={1600} height={1000} sizes="(min-width: 1024px) 33vw, 100vw" className="size-full object-cover" />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold">{p.title}</h3>
        <p className="mt-1 flex-1 text-sm text-ink-muted">{p.blurb}</p>
        <Link href={`/configurator?preset=${p.id}`} className="btn btn-secondary btn-sm mt-4 self-start">Open in configurator <ArrowRight className="size-4" aria-hidden /></Link>
      </div>
    </article>
  );
}

export function FaqList({ items, defaultOpen }: { items: FaqItem[]; defaultOpen?: string }) {
  return (
    <A.Root type="single" collapsible defaultValue={defaultOpen} className="divide-y divide-border border-y border-border">
      {items.map((f, i) => (
        <A.Item key={f.q} value={`q${i}`}>
          <A.Header>
            <A.Trigger className="group flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-[1.0625rem] font-medium">
              {f.q}
              <ChevronDown className="size-5 shrink-0 text-ink-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
            </A.Trigger>
          </A.Header>
          <A.Content className="accordion-content overflow-hidden">
            <p className="prose-calm pb-5">{f.a}</p>
          </A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}

export function CtaBand({ title, body, primary, secondary }: { title: string; body: string; primary?: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  return (
    <section className="container-page mt-24">
      <div className="rounded-lg bg-accent px-6 py-12 text-accent-ink md:px-12 md:py-16">
        <h2 className="display max-w-2xl text-4xl md:text-5xl">{title}</h2>
        <p className="mt-4 max-w-xl opacity-85">{body}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href={primary?.href ?? "/configurator"} className="btn btn-lg bg-accent-ink text-accent hover:opacity-90">{primary?.label ?? "Design your enclosure"}</Link>
          {secondary && <Link href={secondary.href} className="btn btn-lg border-accent-ink/40 text-accent-ink hover:bg-white/10">{secondary.label}</Link>}
        </div>
      </div>
    </section>
  );
}

export function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-accent underline-offset-4 hover:underline">
      {children} <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}
