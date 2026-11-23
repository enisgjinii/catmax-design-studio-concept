"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { EnclosureProduct } from "@/lib/catalog/products";
import { EASE, gsap, useGSAP } from "@/lib/gsap";

/**
 * Desktop: the section pins and the cards travel sideways as you scroll (ScrollTrigger scrub).
 * Mobile / reduced motion: a plain native scroll-snap row, no pinning.
 */
export function Collection({ products }: { products: EnclosureProduct[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const el = track.current;
        const sec = root.current;
        if (!el || !sec) return;
        const dist = () => Math.max(0, el.scrollWidth - sec.clientWidth + 96);
        const slide = gsap.to(el, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: { trigger: sec, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        gsap.utils.toArray<HTMLElement>("[data-card-img]", el).forEach((img) => {
          gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: img, containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
        });
        gsap.from("[data-collection-head]", { autoAlpha: 0, y: 40, duration: 1, ease: EASE.out });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="collection" className="relative overflow-hidden bg-[#0f1713] text-white lg:flex lg:h-svh lg:flex-col lg:justify-center" aria-labelledby="collection-h">
      <div className="container-page w-full pt-20 lg:pt-0" data-collection-head>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">The collection</p>
        <h2 id="collection-h" className="mt-3 max-w-3xl text-[clamp(2.2rem,5.4vw,4.6rem)] font-semibold leading-[1] tracking-[-0.04em]">Four ways to give your cat the outdoors.</h2>
      </div>
      <div ref={track} className="mt-10 flex w-max gap-5 px-4 pb-20 max-lg:w-full max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:overscroll-x-contain max-lg:scroll-px-4 lg:mt-12 lg:gap-6 lg:px-8 lg:pb-0 lg:pl-[max(32px,calc((100vw-1200px)/2+32px))]">
        {products.map((p) => (
          <article key={p.slug} className="group relative w-[82vw] max-w-[460px] shrink-0 snap-start overflow-hidden rounded-[22px] bg-[#18231d] lg:w-[34vw] lg:max-w-[560px]" data-testid={`enclosure-card-${p.slug}`}>
            <Link href={`/enclosures/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`${p.name}: details`}>
              <Image data-card-img src={p.heroRender} alt="" width={1600} height={1000} sizes="(min-width:1024px) 34vw, 82vw" className="size-full scale-[1.12] object-cover" />
              <span className="chip absolute left-4 top-4 !border-0 !bg-black/55 !text-white/90">Demo render</span>
            </Link>
            <div className="p-6">
              <h3 className="text-xl font-semibold tracking-tight">{p.name}</h3>
              <p className="mt-1.5 text-white/65">{p.tagline}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/configurator?kind=${p.kind}`} className="btn btn-sm bg-white text-[#16231d] hover:bg-white/90" data-testid={`configure-${p.slug}`}>Configure <ArrowRight className="size-4" aria-hidden /></Link>
                <Link href={`/enclosures/${p.slug}`} className="btn btn-sm border-white/30 text-white hover:bg-white/10">Details</Link>
              </div>
            </div>
          </article>
        ))}
        <div className="hidden w-[8vw] shrink-0 lg:block" aria-hidden />
      </div>
    </section>
  );
}
