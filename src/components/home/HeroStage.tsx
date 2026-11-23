"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Magnetic } from "@/components/motion/Motion";
import { addAccessory, finalizeConfig } from "@/lib/config/normalize";
import { defaultConfig } from "@/lib/config/defaults";
import type { AccessoryTypeId, DesignConfig } from "@/lib/config/types";
import { EASE, REDUCED, gsap, useGSAP } from "@/lib/gsap";
import { derive } from "@/lib/store/derive";
import { useMediaQuery } from "@/lib/use-media-query";
import { webglAvailable } from "@/lib/webgl";
import type { HeroProgress } from "./HeroScene";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

const ADDS: AccessoryTypeId[] = ["enclosure-catwalk", "spiral-post", "pethouse"];
const W0 = 2400;
const W1 = 5400;
const cache = new Map<string, DesignConfig>();

/** The enclosure at a given scroll step: width and how many accessories have dropped in. */
function heroConfig(width: number, acc: number): DesignConfig {
  const key = `${width}:${acc}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let c = finalizeConfig({ ...defaultConfig("backyard"), name: "Hero", widthMm: width, site: { positionMm: Math.round((14000 - width) / 2 / 100) * 100, distanceMm: 0, rotationDeg: 0 }, access: { kind: "zip", surface: "front", positionMm: width / 2, catFlap: true }, accessories: [] }).config;
  for (let i = 0; i < acc; i++) {
    const r = addAccessory(c, ADDS[i]);
    if (r.ok) c = r.config;
  }
  cache.set(key, c);
  return c;
}

const BEATS = [
  { k: "a", title: null, body: "Pre-stretched CLEARNET netting, designed around your home." },
  { k: "b", title: "Shape it to fit.", body: "Drag a width, a depth, a gutter height. Posts, rails and netting rebuild live." },
  { k: "c", title: "Add what they love.", body: "Catwalks, spiral posts and pethouses snap to positions that actually fit." },
  { k: "d", title: "Then ask for the quote.", body: "A clear brief for CATMAX: dimensions, accessories and honest pricing status." },
] as const;

function useWebgl(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => webglAvailable(),
    () => false,
  );
}

export function HeroStage() {
  const section = useRef<HTMLElement>(null);
  const progress = useRef<HeroProgress>({ p: 0 });
  const reduced = useMediaQuery(REDUCED);
  const webgl = useWebgl();
  const [active, setActive] = useState(true);
  const [canvasUp, setCanvasUp] = useState(false);
  const [step, setStep] = useState({ w: W0, acc: 0 });
  const { active: loading } = useProgress();
  const live = webgl && !reduced;

  const config = useMemo(() => heroConfig(step.w, step.acc), [step]);
  const model = useMemo(() => derive(config).model, [config]);

  useGSAP(
    () => {
      if (!live || !section.current) return;
      const root = section.current;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onToggle: (self) => setActive(self.isActive),
          onUpdate: (self) => {
            const p = self.progress;
            progress.current.p = p;
            const t = Math.min(1, Math.max(0, (p - 0.12) / 0.4));
            const e = t * t * (3 - 2 * t);
            const w = Math.round((W0 + (W1 - W0) * e) / 100) * 100;
            const acc = p > 0.74 ? 3 : p > 0.64 ? 2 : p > 0.54 ? 1 : 0;
            setStep((s) => (s.w === w && s.acc === acc ? s : { w, acc }));
          },
        },
      });
      // Each beat fades/slides in and back out as the scroll passes through its slice.
      const slices: [string, number, number][] = [["[data-beat=a]", 0, 0.2], ["[data-beat=b]", 0.26, 0.5], ["[data-beat=c]", 0.54, 0.76], ["[data-beat=d]", 0.8, 1]];
      slices.forEach(([sel, a, b], i) => {
        const el = root.querySelector(sel);
        if (!el) return;
        if (i > 0) tl.fromTo(el, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: EASE.out }, a);
        if (i < slices.length - 1) tl.to(el, { autoAlpha: 0, y: -50, duration: 0.06 }, b - 0.06);
      });
      tl.fromTo("[data-hero-bar]", { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
      tl.to("[data-hero-hint]", { autoAlpha: 0, duration: 0.04 }, 0.02);
    },
    { scope: section, dependencies: [live] },
  );

  // First paint is the static render (fast LCP); the live scene fades in once its assets are in.
  useEffect(() => {
    if (!loading && webgl) {
      const id = window.setTimeout(() => setCanvasUp(true), 400);
      return () => window.clearTimeout(id);
    }
  }, [loading, webgl]);

  return (
    <section ref={section} className={live ? "relative h-[420svh]" : "relative"} data-testid="hero" aria-labelledby="hero-title">
      <div className={live ? "sticky top-0 h-svh w-full overflow-hidden bg-[#cfdce4]" : "relative w-full overflow-hidden bg-[#cfdce4]"} style={live ? undefined : { minHeight: "min(92svh, 860px)" }}>
        <Image src="/renders/backyard.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        {live && (
          <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: canvasUp ? 1 : 0 }} data-testid="hero-canvas">
            <HeroScene config={config} model={model} progress={progress} active={active} onReady={() => {}} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[rgb(8_14_12/0.62)] via-[rgb(8_14_12/0.08)] to-[rgb(8_14_12/0.5)]" aria-hidden />

        <div className="container-page relative z-10 flex h-full min-h-[inherit] flex-col justify-between py-24 text-white md:py-28">
          <div className="relative flex-1">
            {BEATS.map((b, i) => (
              <div key={b.k} data-beat={b.k} className={"absolute inset-x-0 top-0 max-w-4xl " + (live && i > 0 ? "invisible" : "")} style={live && i > 0 ? { opacity: 0 } : undefined}>
                {i === 0 ? (
                  <>
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">Independent concept for CATMAX</p>
                    <h1 id="hero-title" className="mt-5 text-[clamp(2.8rem,8.6vw,7.4rem)] font-semibold leading-[0.96] tracking-[-0.045em]">
                      Design the outdoor space your cat deserves.
                    </h1>
                  </>
                ) : (
                  <h2 className="text-[clamp(2.6rem,7.6vw,6.6rem)] font-semibold leading-[0.98] tracking-[-0.045em]">{b.title}</h2>
                )}
                <p className="mt-6 max-w-xl text-lg text-white/85 md:text-xl">{b.body}</p>
                {(i === 0 && !live) || i === 3 ? <HeroCtas /> : null}
              </div>
            ))}
            {!live && null}
          </div>
          {live && (
            <div className="flex items-end justify-between gap-6">
              <p data-hero-hint className="flex items-center gap-3 text-sm text-white/80"><span className="inline-block h-9 w-[1.5px] animate-pulse bg-white/70 motion-reduce:animate-none" aria-hidden />Scroll to build it</p>
              <div className="h-[2px] w-40 overflow-hidden rounded bg-white/25" aria-hidden><div data-hero-bar className="h-full origin-left bg-white" /></div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroCtas() {
  return (
    <div className="pointer-events-auto mt-9 flex flex-wrap gap-3">
      <Magnetic>
        <Link href="/configurator" className="btn btn-lg bg-white text-[#16231d] hover:bg-white/90" data-testid="hero-design">Design Your Enclosure</Link>
      </Magnetic>
      <Magnetic>
        <Link href="/enclosures" className="btn btn-lg border-white/60 text-white hover:bg-white/10" data-testid="hero-explore">Explore Enclosures</Link>
      </Magnetic>
    </div>
  );
}
