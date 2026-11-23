"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import type { DesignConfig } from "@/lib/config/types";
import type { EnclosureModel } from "@/lib/geometry/model";
import { useMediaQuery } from "@/lib/use-media-query";
import { useConfigurator } from "@/lib/store/configurator-store";
import { PlanFallback } from "./PlanFallback";
import { labelRegistry, useSlotTip } from "@/components/scene/labels";

const SceneRoot = dynamic(() => import("@/components/scene/SceneRoot"), {
  ssr: false,
  loading: () => <ViewportSkeleton label="Loading 3D engine…" />,
});

export function ViewportSkeleton({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-surface-2" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-ink-muted">
        <div className="size-9 animate-spin rounded-full border-2 border-border border-t-accent motion-reduce:animate-none" />
        <p className="text-sm">{label}</p>
      </div>
    </div>
  );
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: (e: Error) => void; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function DimensionDom({ model }: { model: EnclosureModel }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {model.dimensionLines.map((l) => (
        <span
          key={l.id}
          ref={(el) => {
            if (el) labelRegistry.set(l.id, el);
            else labelRegistry.delete(l.id);
          }}
          className="dim-label absolute left-0 top-0 will-change-transform"
          style={{ opacity: 0 }}
          data-testid={`dim-${l.id}`}
        >
          {l.label}
        </span>
      ))}
    </div>
  );
}

function SlotTipDom() {
  const tip = useSlotTip((t) => t.tip);
  if (!tip) return null;
  return (
    <div className="pointer-events-none fixed z-40 max-w-56" style={{ left: tip.x + 14, top: tip.y + 14 }} role="tooltip">
      <div className="slot-tip" data-ok={tip.ok}>
        <strong>{tip.title}</strong>
        <span>{tip.message}</span>
      </div>
    </div>
  );
}

type Phase = "checking" | "ready" | "unsupported" | "lost" | "error";

let webglSupport: "yes" | "no" | null = null;
function useWebglSupport(attempt: number): "checking" | "yes" | "no" {
  return useSyncExternalStore(
    () => () => {},
    () => {
      // Allow tests (and users on locked-down browsers) to force the no-WebGL path.
      if (new URLSearchParams(window.location.search).get("webgl") === "off") return "no";
      if (attempt >= 0 && webglSupport === null) webglSupport = webglAvailable() ? "yes" : "no";
      return webglSupport ?? "no";
    },
    () => "checking" as const,
  );
}

/** Slim progress bar while real textures, HDRI and models stream in. */
function AssetProgress() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20" role="status" aria-label="Loading scenery">
      <div className="h-0.5 bg-accent transition-[width] duration-300" style={{ width: `${Math.max(6, progress)}%` }} />
      <p className="mx-auto mt-3 w-fit rounded-full border border-border bg-surface/90 px-3 py-1 text-xs text-ink-muted shadow-card backdrop-blur">Loading scenery…</p>
    </div>
  );
}

export function Viewport({ config, model }: { config: DesignConfig; model: EnclosureModel }) {
  const store = useConfigurator();
  const [failure, setFailure] = useState<"lost" | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const coarse = useMediaQuery("(pointer: coarse)");
  const narrow = useMediaQuery("(max-width: 767px)");
  const support = useWebglSupport(attempt);
  const lowCores = typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 8) <= 4;
  const quality: "high" | "balanced" = coarse || narrow || lowCores ? "balanced" : "high";

  const phase: Phase = support === "checking" ? "checking" : support === "no" ? "unsupported" : (failure ?? "ready");

  const retry = useCallback(() => {
    webglSupport = null;
    setFailure(null);
    setAttempt((a) => a + 1);
  }, []);

  const fallback = useMemo(() => <PlanFallback model={model} config={config} />, [model, config]);
  const showFallback = phase === "unsupported" || phase === "error" || phase === "lost";

  return (
    <div className="relative size-full overflow-hidden bg-surface-2" data-testid="viewport" data-phase={phase}>
      {phase === "checking" && <ViewportSkeleton label="Preparing 3D view…" />}
      {phase === "ready" && (
        <SceneBoundary key={attempt} onError={() => setFailure("error")} fallback={null}>
          <SceneRoot
            config={config}
            model={model}
            selectedAccessoryId={store.selectedAccessoryId}
            onMoveAccessory={store.moveAccessory}
            command={store.camera}
            autoRotate={store.autoRotate}
            showDimensions={store.showDimensions}
            epoch={store.designEpoch}
            quality={quality}
            reducedMotion={reduced}
            onContextLost={() => setFailure("lost")}
          />
        </SceneBoundary>
      )}
      {phase === "ready" && <AssetProgress />}
      {phase === "ready" && store.showDimensions && <DimensionDom model={model} />}
      <SlotTipDom />
      {showFallback && (
        <div className="absolute inset-0 flex flex-col bg-surface-2" data-testid="webgl-fallback">
          <div role="alert" className="m-3 flex items-start gap-3 rounded-lg border border-border bg-surface p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">
                {phase === "unsupported" ? "3D view isn’t available in this browser." : phase === "lost" ? "The 3D view paused because the graphics context was lost." : "The 3D view hit a problem."}
              </p>
              <p className="text-ink-muted">Everything else still works: here’s a plan view of your design, and the summary and quote are unaffected.</p>
            </div>
            <button type="button" onClick={retry} className="btn btn-secondary btn-sm shrink-0">
              <RefreshCw className="size-3.5" aria-hidden /> Retry 3D
            </button>
          </div>
          <div className="min-h-0 flex-1">{fallback}</div>
        </div>
      )}
    </div>
  );
}
