"use client";

import { AlertCircle, AlertTriangle, Check, Copy, Download, FileJson, FileText, Info, Link2, Save } from "lucide-react";
import { useState } from "react";
import { KIND_LABEL, CABOODLES } from "@/lib/catalog/products";
import { exportJson, encodeDesign, SHARE_PARAM } from "@/lib/config/serialize";
import { downloadPdf, downloadText } from "@/lib/export/download";
import { buildSummary, accessoryRows } from "@/lib/quote/summary";
import { designReference } from "@/lib/config/serialize";
import { useConfigurator } from "@/lib/store/configurator-store";
import { useDerived } from "@/lib/store/derive";
import { formatAud, formatMm } from "@/lib/units";
import { cn } from "@/lib/utils";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function SummaryPanel({ onRequestQuote }: { onRequestQuote: () => void }) {
  const config = useConfigurator((s) => s.config);
  const notes = useConfigurator((s) => s.notes);
  const { model, validation, quote } = useDerived(config);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rows = accessoryRows(config, model);
  const d = model.dims;

  const pdf = async () => {
    setBusy(true);
    setErr(null);
    try {
      await downloadPdf(buildSummary(config, model, quote));
    } catch {
      setErr("Couldn’t build the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="summary-panel">
      <div>
        <p className="eyebrow">Your design</p>
        <h2 className="mt-1 text-lg font-semibold leading-tight" data-testid="summary-name">{config.name}</h2>
        <p className="text-xs text-ink-muted">Reference <span className="font-mono" data-testid="summary-ref">{designReference(config)}</span></p>
      </div>

      {notes.length > 0 && (
        <ul className="space-y-1 rounded-md bg-accent-soft p-3 text-sm" role="status" data-testid="adjust-notes">
          {notes.map((n, i) => <li key={i} className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{n}</li>)}
        </ul>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm" data-testid="summary-specs">
        <dt className="text-ink-muted">Type</dt><dd className="text-right font-medium">{config.kind === "caboodle" ? CABOODLES[config.variant].name : KIND_LABEL[config.kind]}</dd>
        <dt className="text-ink-muted">Width</dt><dd className="text-right tabular-nums" data-testid="spec-width">{formatMm(d.widthMm)}</dd>
        <dt className="text-ink-muted">Depth</dt><dd className="text-right tabular-nums" data-testid="spec-depth">{formatMm(d.depthMm)}</dd>
        <dt className="text-ink-muted">{config.kind === "backyard" ? "Outer height" : "Height"}</dt><dd className="text-right tabular-nums" data-testid="spec-height">{formatMm(d.heightMm)}</dd>
        {config.kind === "backyard" && (<><dt className="text-ink-muted">Gutter height</dt><dd className="text-right tabular-nums">{formatMm(d.wallHeightMm)}</dd></>)}
        <dt className="text-ink-muted">Frame / net</dt><dd className="text-right capitalize">{config.finish.frame} / {config.finish.net}</dd>
        <dt className="text-ink-muted">Access</dt><dd className="text-right capitalize">{config.access.kind}, {config.access.surface}{config.access.catFlap ? " + cat flap" : ""}</dd>
      </dl>

      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Accessories ({rows.length})</h3>
        {rows.length === 0 ? <p className="text-sm text-ink-muted">None yet. Add some from the Accessories panel.</p> : (
          <ul className="space-y-1.5 text-sm" data-testid="summary-accessories">
            {rows.map((r, i) => (
              <li key={i} className="flex flex-col"><span className="font-medium">{r.name} <span className="font-normal text-ink-muted">· {r.option}</span></span><span className="text-xs text-ink-muted">{r.position}</span></li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border border-border bg-surface p-3" data-testid="pricing-box">
        <p className="eyebrow">Pricing status</p>
        <p className="mt-1 text-xl font-semibold leading-tight" data-testid="quote-headline">{quote.headline}</p>
        <p className="mt-1 text-sm text-ink-muted">{quote.subline}</p>
        <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
          {quote.lines.map((l) => (
            <li key={l.key} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0">{l.qty > 1 ? `${l.qty} × ` : ""}{l.label}{l.detail ? <span className="block text-xs text-ink-muted">{l.detail}</span> : null}</span>
              <span className={cn("shrink-0 text-right tabular-nums", l.amountAud === null || l.status === "quote-required" ? "text-warn" : "")}>
                {l.status === "included" ? "Included" : l.amountAud === null || l.status === "quote-required" ? "Quote required" : <>{formatAud(l.amountAud)}{l.status === "published-average" ? <span className="block text-[11px] text-ink-muted">avg rate</span> : null}{l.freight ? <span className="block text-[11px] text-ink-muted">+ freight</span> : null}</>}
              </span>
            </li>
          ))}
        </ul>
        <details className="mt-3 text-xs text-ink-muted">
          <summary className="cursor-pointer font-medium text-ink">Pricing notes</summary>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">{quote.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </details>
      </div>

      <div data-testid="validation">
        <h3 className="mb-1.5 text-sm font-semibold">Checks</h3>
        <ul className="space-y-1.5 text-sm">
          {validation.errors.map((e, i) => <li key={`e${i}`} className="flex gap-2 text-danger" data-testid="issue-error"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /><span><span className="sr-only">Problem: </span>{e.message}</span></li>)}
          {validation.warnings.map((e, i) => <li key={`w${i}`} className="flex gap-2 text-warn"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /><span><span className="sr-only">Warning: </span>{e.message}</span></li>)}
          {validation.valid && validation.warnings.length === 0 && <li className="flex gap-2 text-success"><Check className="mt-0.5 size-4 shrink-0" aria-hidden />Layout checks passed.</li>}
          {validation.infos.map((e, i) => <li key={`i${i}`} className="flex gap-2 text-ink-muted"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{e.message}</li>)}
        </ul>
      </div>

      <div className="space-y-2">
        <button type="button" className="btn btn-primary w-full" onClick={onRequestQuote} disabled={!validation.valid} data-testid="request-quote">
          <FileText className="size-4" aria-hidden /> Request a quote
        </button>
        {!validation.valid && <p className="text-xs text-danger">Fix {validation.errors.length} problem{validation.errors.length === 1 ? "" : "s"} above to request a quote.</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={pdf} disabled={busy} data-testid="summary-download-pdf"><Download className="size-4" aria-hidden />{busy ? "Preparing…" : "PDF summary"}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadText(exportJson(config), `catmax-concept-${designReference(config)}.json`, "application/json")} data-testid="export-json"><FileJson className="size-4" aria-hidden />Export JSON</button>
        </div>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <p className="text-[11px] leading-snug text-ink-faint">Independent concept by ANEN Builds. Not an official CATMAX quotation. Visualisation does not imply structural approval.</p>
      </div>
    </div>
  );
}

export function SaveSharePanel() {
  const config = useConfigurator((s) => s.config);
  const saved = useConfigurator((s) => s.saved);
  const rename = useConfigurator((s) => s.rename);
  const save = useConfigurator((s) => s.saveCurrent);
  const open = useConfigurator((s) => s.openSaved);
  const dup = useConfigurator((s) => s.duplicateSaved);
  const del = useConfigurator((s) => s.deleteSaved);
  const announce = useConfigurator((s) => s.announce);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const [shareUrl, setShareUrl] = useState<string>("");

  const copyLink = async () => {
    const url = `${window.location.origin}/configurator?${SHARE_PARAM}=${encodeDesign(config)}`;
    setShareUrl(url);
    const ok = await copyText(url);
    setCopied(ok ? "ok" : "fail");
    announce(ok ? "Design link copied." : "Couldn’t copy automatically. The link is shown below.");
    window.setTimeout(() => setCopied("idle"), 3500);
  };

  return (
    <div className="space-y-4" data-testid="save-share">
      <div>
        <label htmlFor="design-name" className="field-label">Design name</label>
        <input id="design-name" className="input" value={config.name} maxLength={60} onChange={(e) => rename(e.target.value)} data-testid="design-name" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => save()} data-testid="save-design"><Save className="size-4" aria-hidden />Save here</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink} data-testid="copy-link">
          {copied === "ok" ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />}{copied === "ok" ? "Copied" : "Copy link"}
        </button>
      </div>
      {(copied === "fail" || shareUrl) && (
        <div>
          <label htmlFor="share-url" className="sr-only">Design link</label>
          <input id="share-url" readOnly className="input !text-xs font-mono" value={shareUrl} onFocus={(e) => e.currentTarget.select()} data-testid="share-url" />
        </div>
      )}
      <p className="text-xs text-ink-muted">Designs save to this browser only. Links contain just the design, never personal details.</p>
      <div>
        <h4 className="mb-1.5 text-sm font-semibold">Saved designs ({saved.length})</h4>
        {saved.length === 0 ? <p className="text-sm text-ink-muted">Nothing saved yet.</p> : (
          <ul className="space-y-2" data-testid="saved-list">
            {saved.map((s) => (
              <li key={s.id} className="rounded-md border border-border bg-surface p-2.5" data-testid="saved-item">
                <p className="truncate text-sm font-medium">{s.name}</p>
                <p className="text-xs text-ink-muted">{KIND_LABEL[s.config.kind]} · {new Date(s.savedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}</p>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => open(s.id)} data-testid="open-saved">Open</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => dup(s.id)}><Copy className="size-3.5" aria-hidden />Duplicate</button>
                  <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => del(s.id)} aria-label={`Delete ${s.name}`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
