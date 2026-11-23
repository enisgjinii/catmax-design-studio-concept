"use client";

import { ArrowLeft, ChevronUp, Info, Maximize2, Orbit, PanelRight, Redo2, RotateCcw, Ruler, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { Accordion, Modal, Section, Segmented } from "@/components/ui/primitives";
import { useConfigurator, type CameraView } from "@/lib/store/configurator-store";
import { useDerived } from "@/lib/store/derive";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/use-media-query";
import { AccessoryControls } from "./AccessoryControls";
import { AccessControls, FinishControls, KindPicker, PositionControls, SizeControls } from "./DesignControls";
import { QuoteFlow } from "./QuoteFlow";
import { SaveSharePanel, SummaryPanel } from "./SummaryPanel";
import { Viewport } from "./Viewport";

const VIEWS: { id: Exclude<CameraView, "fit">; label: string; sr: string }[] = [
  { id: "perspective", label: "3D", sr: "Perspective view" },
  { id: "front", label: "Front", sr: "Front view" },
  { id: "side", label: "Side", sr: "Side view" },
  { id: "top", label: "Top", sr: "Top view" },
];

function ControlSections({ idPrefix = "" }: { idPrefix?: string }) {
  void idPrefix;
  return (
    <Accordion defaultValue={["size", "accessories"]}>
      <Section value="size" title="Size" hint="Drag to resize. The 3D model updates live.">
        <SizeControls />
      </Section>
      <Section value="position" title="Position" hint="Where it sits on your property">
        <PositionControls />
      </Section>
      <Section value="finish" title="Finish" hint="Frame and net colour">
        <FinishControls />
      </Section>
      <Section value="access" title="Access" hint="Entry, placement and cat flap">
        <AccessControls />
      </Section>
      <Section value="accessories" title="Accessories" hint="Catwalks, climbing, tunnels and more">
        <AccessoryControls />
      </Section>
      <Section value="save" title="Save & share" hint="Keep it, copy a link, reopen later">
        <SaveSharePanel />
      </Section>
    </Accordion>
  );
}

function IconButton({ label, onClick, pressed, children, testId }: { label: string; onClick: () => void; pressed?: boolean; children: React.ReactNode; testId?: string }) {
  return (
    <button type="button" className={cn("btn btn-icon border border-border bg-surface/90 shadow-card backdrop-blur hover:bg-surface-2", pressed && "!border-accent !bg-accent-soft")} aria-label={label} aria-pressed={pressed} title={label} onClick={onClick} data-testid={testId}>
      {children}
    </button>
  );
}

function Toolbar({ onSummary }: { onSummary: () => void }) {
  const cam = useConfigurator((s) => s.camera.view);
  const setCamera = useConfigurator((s) => s.setCamera);
  const auto = useConfigurator((s) => s.autoRotate);
  const toggleAuto = useConfigurator((s) => s.toggleAutoRotate);
  const dims = useConfigurator((s) => s.showDimensions);
  const toggleDims = useConfigurator((s) => s.toggleDimensions);
  const active = cam;
  return (
    <>
      <div className="absolute left-3 top-3 z-10 max-w-[calc(100%-72px)]">
        <div role="group" aria-label="Camera views" className="flex gap-0.5 rounded-full border border-border bg-surface/90 p-1 shadow-card backdrop-blur">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-label={v.sr} aria-pressed={active === v.id} onClick={() => setCamera(v.id)} data-testid={`view-${v.id}`} className={cn("min-h-9 rounded-full px-3 text-[0.8125rem] font-medium transition-colors", active === v.id ? "bg-accent text-accent-ink" : "text-ink-muted hover:text-ink")}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
        <IconButton label="Fit to enclosure" onClick={() => setCamera("fit")} testId="view-fit"><Maximize2 className="size-[18px]" aria-hidden /></IconButton>
        <IconButton label="Reset camera" onClick={() => setCamera("perspective")} testId="view-reset"><RotateCcw className="size-[18px]" aria-hidden /></IconButton>
        <IconButton label="Auto-rotate" pressed={auto} onClick={toggleAuto} testId="toggle-rotate"><Orbit className="size-[18px]" aria-hidden /></IconButton>
        <IconButton label="Show dimensions" pressed={dims} onClick={toggleDims} testId="toggle-dims"><Ruler className="size-[18px]" aria-hidden /></IconButton>
        <div className="hidden lg:block xl:hidden"><IconButton label="Open summary" onClick={onSummary} testId="open-summary"><PanelRight className="size-[18px]" aria-hidden /></IconButton></div>
      </div>
    </>
  );
}

function StatusPill({ onClick }: { onClick: () => void }) {
  const config = useConfigurator((s) => s.config);
  const { validation, model } = useDerived(config);
  const n = validation.errors.length;
  return (
    <button type="button" onClick={onClick} className={cn("absolute bottom-3 left-3 z-10 flex min-h-9 max-w-[calc(100%-24px)] items-center gap-2 rounded-full border bg-surface/90 px-3 py-1.5 text-xs shadow-card backdrop-blur", n ? "border-danger text-danger" : "border-border text-ink-muted")} data-testid="status-pill">
      <span className={cn("size-2 shrink-0 rounded-full", n ? "bg-danger" : "bg-success")} aria-hidden />
      <span className="truncate">{n ? `${n} problem${n === 1 ? "" : "s"} to fix` : `${(model.dims.widthMm / 1000).toFixed(1)} × ${(model.dims.depthMm / 1000).toFixed(1)} × ${(model.dims.heightMm / 1000).toFixed(1)} m · layout OK`}</span>
    </button>
  );
}

function Notices() {
  const notices = useConfigurator((s) => s.notices);
  const dismiss = useConfigurator((s) => s.dismissNotices);
  if (notices.length === 0) return null;
  return (
    <div className="absolute inset-x-3 top-16 z-20 mx-auto max-w-lg rounded-md border border-border bg-surface p-3 text-sm shadow-pop" role="status" data-testid="notices">
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        <ul className="min-w-0 flex-1 space-y-1">{notices.map((n, i) => <li key={i}>{n}</li>)}</ul>
        <button type="button" className="btn btn-ghost btn-icon !size-8 !min-h-8" aria-label="Dismiss message" onClick={dismiss}><X className="size-4" aria-hidden /></button>
      </div>
    </div>
  );
}

export function ConfiguratorApp() {
  const store = useConfigurator();
  const config = store.config;
  const live = useDerived(config);
  const deferred = useDeferredValue(config);
  const sceneDerived = useDerived(deferred);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const isLg = useMediaQuery("(min-width: 1024px)");
  const isXl = useMediaQuery("(min-width: 1280px)");
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState<"design" | "extras" | "summary">("design");
  const capture = useConfigurator((s) => s.captureMode);

  useEffect(() => {
    store.hydrate(window.location.search);
    const q = new URLSearchParams(window.location.search);
    if (q.get("capture") === "1") {
      // Render-only mode used by scripts/capture-renders.mjs to produce the demo gallery images.
      useConfigurator.setState({ showDimensions: false, captureMode: true });
      const view = q.get("view") as CameraView | null;
      if (view && ["front", "side", "top"].includes(view)) window.setTimeout(() => useConfigurator.getState().setCamera(view), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const t = e.target as HTMLElement | null;
      if (t && /^(input|textarea|select)$/i.test(t.tagName)) return;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  const quote = () => {
    setSummaryOpen(false);
    setQuoteOpen(true);
  };

  if (capture) {
    return <div className="fixed inset-0"><Viewport config={deferred} model={sceneDerived.model} /></div>;
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-bg" data-testid="configurator" data-hydrated={store.hydrated}>
      <div role="status" aria-live="polite" className="sr-only" data-testid="announcer">{store.announcement}</div>

      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-2 sm:px-4" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <Link href="/" className="btn btn-ghost btn-icon shrink-0" aria-label="Back to the concept site"><ArrowLeft className="size-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight" data-testid="header-name">{config.name}</p>
          <p className="truncate text-[11px] leading-tight text-ink-muted">Independent concept · not an official CATMAX product</p>
        </div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={store.undo} disabled={store.past.length === 0} aria-label="Undo" data-testid="undo"><Undo2 className="size-[18px]" aria-hidden /></button>
        <button type="button" className="btn btn-ghost btn-icon" onClick={store.redo} disabled={store.future.length === 0} aria-label="Redo" data-testid="redo"><Redo2 className="size-[18px]" aria-hidden /></button>
        <button type="button" className="btn btn-ghost btn-icon" onClick={store.reset} aria-label="Reset design to defaults" data-testid="reset"><RotateCcw className="size-[18px]" aria-hidden /></button>
        <button type="button" className="btn btn-primary btn-sm hidden lg:inline-flex" onClick={quote} disabled={!live.validation.valid} data-testid="header-quote">Request a quote</button>
      </header>

      <div className="flex min-h-0 flex-1">
        {isLg && (
        <aside aria-label="Design controls" className="w-[360px] shrink-0 overflow-y-auto overscroll-contain border-r border-border bg-surface" data-testid="controls-desktop">
          <div className="space-y-4 p-4">
            <div>
              <h2 className="eyebrow mb-2">Space</h2>
              <KindPicker />
            </div>
            <ControlSections />
          </div>
        </aside>
        )}

        <main id="main" className="relative min-w-0 flex-1" aria-label="3D enclosure view">
          {store.hydrated ? <Viewport config={deferred} model={sceneDerived.model} /> : <div className="skeleton absolute inset-0" aria-hidden />}
          <Toolbar onSummary={() => setSummaryOpen(true)} />
          <StatusPill onClick={() => (window.matchMedia("(min-width:1024px)").matches ? setSummaryOpen(true) : (setSheet(true), setTab("summary")))} />
          <Notices />
        </main>

        {isXl && (
        <aside aria-label="Design summary" className="w-[340px] shrink-0 overflow-y-auto overscroll-contain border-l border-border bg-surface p-4" data-testid="summary-desktop">
          <SummaryPanel onRequestQuote={quote} />
        </aside>
        )}
      </div>

      {/* Mobile / tablet dock */}
      {!isLg && (
      <div className="shrink-0 border-t border-border bg-surface" data-testid="mobile-dock">
        {sheet && (
          <div className="max-h-[48dvh] overflow-y-auto overscroll-contain border-b border-border" data-testid="mobile-sheet">
            <div className="sticky top-0 z-10 bg-surface px-3 pb-2 pt-3">
              <Segmented<"design" | "extras" | "summary"> label="Panel" value={tab} onChange={setTab} options={[
                { value: "design", label: "Design", testId: "tab-design" },
                { value: "extras", label: "Accessories", testId: "tab-extras" },
                { value: "summary", label: "Summary", testId: "tab-summary" },
              ]} />
            </div>
            <div className="px-4 pb-4 pt-1">
              {tab === "design" && (<div className="space-y-4"><KindPicker /><ControlSections /></div>)}
              {tab === "extras" && <AccessoryControls />}
              {tab === "summary" && <SummaryPanel onRequestQuote={quote} />}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 px-3 pt-2 safe-bottom">
          <button type="button" className="btn btn-secondary btn-sm shrink-0" aria-expanded={sheet} onClick={() => setSheet((s) => !s)} data-testid="sheet-toggle">
            <ChevronUp className={cn("size-4 transition-transform", sheet && "rotate-180")} aria-hidden />
            {sheet ? "Close" : "Customise"}
          </button>
          <p className="min-w-0 flex-1 truncate text-xs text-ink-muted" data-testid="dock-price">{live.quote.headline}</p>
          <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={quote} disabled={!live.validation.valid} data-testid="dock-quote">Request quote</button>
        </div>
      </div>
      )}

      <Modal open={summaryOpen && !isXl} onOpenChange={setSummaryOpen} title="Design summary" variant="sheet" className="sm:!w-[min(440px,calc(100vw-24px))]">
        <SummaryPanel onRequestQuote={quote} />
      </Modal>
      <Modal open={quoteOpen} onOpenChange={setQuoteOpen} title="Request a quote" description="Review your design and enter your details. This demo creates a summary on your device." variant="sheet" className="sm:!w-[min(760px,calc(100vw-24px))]">
        <QuoteFlow config={config} derived={live} onDone={() => setQuoteOpen(false)} />
      </Modal>
    </div>
  );
}
