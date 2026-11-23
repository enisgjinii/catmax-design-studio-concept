"use client";

import { Dialog } from "radix-ui";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CATMAX_CONTACT } from "@/lib/catalog/sources";
import { NAV } from "@/lib/content";
import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className="text-[1.05rem] font-semibold tracking-[0.22em]">CATMAX</span>
      <span className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-muted">Design Studio</span>
    </span>
  );
}

export function ConceptStrip() {
  return (
    <div className="border-b border-border bg-surface-2 text-xs text-ink-muted">
      <div className="container-page flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-1.5">
        <p>
          <strong className="font-semibold text-ink">Independent concept by ANEN Builds.</strong> Not an official CATMAX product, quote or order.
        </p>
        <Link href="/demo" className="font-medium text-accent underline-offset-4 hover:underline">
          Presenting to CATMAX? Open the demo →
        </Link>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Catmax Design Studio concept, home" className="shrink-0">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined} className={cn("rounded-full px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink", path.startsWith(n.href) && "bg-surface-2 text-ink")}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/configurator" className="btn btn-primary btn-sm hidden sm:inline-flex" data-testid="nav-design">
            Design your enclosure
          </Link>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="btn btn-secondary btn-icon lg:hidden" aria-label="Open menu">
              <Menu className="size-5" aria-hidden />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="anim-fade fixed inset-0 z-50 bg-[rgb(10_16_12/0.5)]" />
              <Dialog.Content className="anim-sheet fixed inset-y-0 right-0 z-50 flex w-[min(340px,88vw)] flex-col border-l border-border bg-bg p-5 outline-none">
                <div className="flex items-center justify-between">
                  <Dialog.Title className="text-sm font-semibold uppercase tracking-widest text-ink-muted">Menu</Dialog.Title>
                  <Dialog.Close className="btn btn-ghost btn-icon" aria-label="Close menu"><X className="size-5" aria-hidden /></Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">Site navigation</Dialog.Description>
                <nav aria-label="Mobile" className="mt-4 flex flex-col">
                  {[{ href: "/", label: "Home" }, ...NAV, { href: "/demo", label: "Client demo" }].map((n) => (
                    <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="border-b border-border py-3.5 text-lg" aria-current={path === n.href ? "page" : undefined}>
                      {n.label}
                    </Link>
                  ))}
                </nav>
                <Link href="/configurator" onClick={() => setOpen(false)} className="btn btn-primary mt-6">Design your enclosure</Link>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm text-ink-muted">
            An independent concept showing how an interactive 3D configurator could help customers design a CATMAX enclosure before requesting a quote.
          </p>
          <p className="mt-4 max-w-xs text-xs text-ink-faint">
            Prepared by ANEN Builds. CATMAX® and CLEARNET® names belong to their owners and are used here only to describe CATMAX’s published products.
          </p>
        </div>
        <FooterCol title="Explore" links={[["/enclosures", "Enclosures"], ["/accessories", "Accessories"], ["/gallery", "Gallery"], ["/configurator", "Design your enclosure"]]} />
        <FooterCol title="Concept" links={[["/demo", "Client demo"], ["/about", "About this concept"], ["/faq", "FAQ"], ["/contact", "Contact"]]} />
        <div>
          <h2 className="eyebrow">Official CATMAX</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a className="hover:underline" href="https://catmax.com.au/" rel="noopener noreferrer" target="_blank">catmax.com.au</a></li>
            <li><a className="hover:underline" href="https://catmax.com.au/photo-gallery/" rel="noopener noreferrer" target="_blank">Real installation photos</a></li>
            <li>{CATMAX_CONTACT.phone}</li>
            <li className="text-ink-muted">{CATMAX_CONTACT.address}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="container-page py-4 text-xs text-ink-faint">Independent concept. Prices and specifications marked “published” were read from catmax.com.au on 22 Nov 2026 and may have changed.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="eyebrow">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([href, label]) => (
          <li key={href}><Link href={href} className="hover:underline">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
