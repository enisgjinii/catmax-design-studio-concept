"use client";

import { type ElementType, type ReactNode, useRef } from "react";
import { EASE, NO_PREF, ScrollTrigger, SplitText, gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * Elements start hidden via CSS (`.js-reveal`, see globals.css) so there is no flash before GSAP runs,
 * and are shown immediately for reduced-motion users and when JavaScript is unavailable.
 */

/** Fade + rise on scroll. With `stagger`, animates the direct children instead. */
export function Reveal({ children, className, as: Tag = "div", y = 36, delay = 0, stagger = 0 }: { children: ReactNode; className?: string; as?: ElementType; y?: number; delay?: number; stagger?: number }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_PREF, () => {
        const el = ref.current;
        if (!el) return;
        const targets = stagger ? Array.from(el.children) : [el];
        gsap.set(el, { opacity: 1 });
        gsap.fromTo(targets, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: 1.1, delay, stagger, ease: EASE.out, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={cn("js-reveal", className)}>
      {children}
    </Tag>
  );
}

/** Apple-style masked line reveal for headings. Keeps accessible text (SplitText aria). */
export function SplitLines({ children, className, as: Tag = "h2", delay = 0, onLoad = false }: { children: string; className?: string; as?: ElementType; delay?: number; onLoad?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_PREF, () => {
        const el = ref.current;
        if (!el) return;
        let split: SplitText | undefined;
        let cancelled = false;
        document.fonts.ready.then(() => {
          if (cancelled) return;
          gsap.set(el, { opacity: 1 });
          split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
          gsap.from(split.lines, {
            yPercent: 110,
            duration: 1.2,
            delay,
            stagger: 0.09,
            ease: EASE.expo,
            scrollTrigger: onLoad ? undefined : { trigger: el, start: "top 90%", once: true },
          });
        });
        return () => {
          cancelled = true;
          split?.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={cn("js-reveal", className)}>
      {children}
    </Tag>
  );
}

/** Words light up one by one as you scroll through the paragraph (scrubbed). */
export function WordScrub({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_PREF, () => {
        const el = ref.current;
        if (!el) return;
        let split: SplitText | undefined;
        let st: ScrollTrigger | undefined;
        document.fonts.ready.then(() => {
          gsap.set(el, { opacity: 1 });
          split = SplitText.create(el, { type: "words" });
          const tween = gsap.fromTo(split.words, { opacity: 0.18 }, { opacity: 1, stagger: 0.12, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: 0.6 } });
          st = tween.scrollTrigger;
        });
        return () => {
          st?.kill();
          split?.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <p ref={ref} className={cn("js-reveal", className)}>
      {children}
    </p>
  );
}

/** Counts up to a number when scrolled into view. */
export function Counter({ to, suffix = "", className }: { to: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_PREF, () => {
        const el = ref.current;
        if (!el) return;
        const o = { v: 0 };
        gsap.to(o, { v: to, duration: 1.8, ease: EASE.out, onUpdate: () => (el.textContent = `${Math.round(o.v)}${suffix}`), scrollTrigger: { trigger: el, start: "top 90%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <span ref={ref} className={className}>
      {to}
      {suffix}
    </span>
  );
}

/** Buttons that lean toward the pointer. Fine pointers only. */
export function Magnetic({ children, className, strength = 0.28 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const el = ref.current;
        if (!el) return;
        const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: EASE.out });
        const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: EASE.out });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * strength);
          yTo((e.clientY - (r.top + r.height / 2)) * strength);
        };
        const leave = () => {
          xTo(0);
          yTo(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <span ref={ref} className={cn("inline-block", className)}>
      {children}
    </span>
  );
}

/** Slow parallax drift for an image inside an overflow-hidden frame. */
export function Parallax({ children, className, amount = 9 }: { children: ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_PREF, () => {
        const inner = ref.current?.firstElementChild;
        if (!inner || !ref.current) return;
        gsap.fromTo(inner, { yPercent: -amount, scale: 1.12 }, { yPercent: amount, scale: 1.12, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={cn("overflow-hidden", className)}>
      {children}
    </div>
  );
}
