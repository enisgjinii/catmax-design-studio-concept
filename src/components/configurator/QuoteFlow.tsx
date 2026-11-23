"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Copy, Download, FileJson, ImagePlus, Info, X } from "lucide-react";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { downloadPdf, downloadText } from "@/lib/export/download";
import { exportJson } from "@/lib/config/serialize";
import type { DesignConfig, EnclosureKind } from "@/lib/config/types";
import { AU_STATES, ENCLOSURE_TYPE_OPTIONS, INSTALL_LOCATIONS, PHOTO_RULES, quoteRequestSchema, validatePhoto, type QuoteRequestInput } from "@/lib/quote/request-schema";
import { getSubmitter } from "@/lib/quote/submit";
import { buildSummary, summaryText, type QuoteRequestSummary } from "@/lib/quote/summary";
import type { Derived } from "@/lib/store/derive";

const LOCATION_FOR: Record<EnclosureKind, QuoteRequestInput["location"]> = { backyard: "backyard", patio: "patio", balcony: "balcony", caboodle: "backyard" };

function Field({ label, error, children, id, hint }: { label: string; error?: string; children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode; id: string; hint?: string }) {
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": describedBy })}
      {hint && !error ? <p id={hintId} className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
      {error ? <p id={errId} className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}

export function QuoteFlow({ config, derived, onDone }: { config: DesignConfig; derived: Derived; onDone?: () => void }) {
  const uid = useId();
  const [summary, setSummary] = useState<QuoteRequestSummary | null>(null);
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitNote, setSubmitNote] = useState<string | null>(null);
  const submitter = useMemo(() => getSubmitter(), []);

  const { register, handleSubmit, formState: { errors, isSubmitted }, getValues } = useForm<QuoteRequestInput>({
    resolver: zodResolver(quoteRequestSchema),
    mode: "onTouched",
    defaultValues: {
      firstName: "", lastName: "", email: "", phone: "", suburb: "", postcode: "",
      enclosureType: config.kind, numberOfCats: "1", location: LOCATION_FOR[config.kind], requirements: "", consent: false as unknown as true,
    },
  });

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  const errorCount = Object.keys(errors).length;
  const blocked = !derived.validation.valid;

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    let next = [...photos];
    let err: string | null = null;
    for (const f of Array.from(files)) {
      const problem = validatePhoto(f, next.length);
      if (problem) {
        err = problem;
        continue;
      }
      next = [...next, { file: f, url: URL.createObjectURL(f) }];
    }
    setPhotos(next);
    setPhotoError(err);
  };

  const onValid = async (values: QuoteRequestInput) => {
    const { consent, ...rest } = values;
    const s = buildSummary(config, derived.model, derived.quote, { ...rest, consentAcknowledged: consent, photoNames: photos.map((p) => p.file.name) });
    const res = await submitter.submit(s);
    if (res.kind === "failed") {
      setSubmitNote(`Couldn’t send: ${res.message} Your details are still here, so you can try again or download the summary instead.`);
      return;
    }
    setSubmitNote(res.kind === "sent" ? `Sent. Receipt: ${res.receipt}` : null);
    setSummary(s);
  };

  const run = async (name: string, fn: () => Promise<void> | void) => {
    setBusy(name);
    setNotice(null);
    try {
      await fn();
    } catch {
      setNotice("That export didn’t work. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  /* ---------------- preview ---------------- */
  if (summary) {
    const text = summaryText(summary);
    return (
      <div className="space-y-4" data-testid="quote-preview">
        <div ref={(el) => el?.focus()} tabIndex={-1} className="rounded-md border border-warn/40 bg-warn-soft p-3 text-sm outline-none" role="status">
          <p className="flex items-center gap-2 font-semibold text-warn">
            <Info className="size-4" aria-hidden />
            {submitter.transmits ? "Request sent" : "Demo preview — nothing has been sent"}
          </p>
          <p className="mt-1 text-ink">
            {submitter.transmits
              ? submitNote
              : "This concept has no backend and does not contact CATMAX. Download the summary below and send it to CATMAX yourself if you wish."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy === "pdf"} onClick={() => run("pdf", () => downloadPdf(summary))} data-testid="download-pdf">
            <Download className="size-4" aria-hidden /> {busy === "pdf" ? "Preparing…" : "Download PDF"}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadText(exportJson(config, { summary }), `catmax-concept-${summary.reference}.json`, "application/json")}>
            <FileJson className="size-4" aria-hidden /> Download JSON
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => run("copy", async () => { await navigator.clipboard.writeText(text); setNotice("Summary copied."); })}>
            <Copy className="size-4" aria-hidden /> Copy text
          </button>
        </div>
        {notice && <p role="status" className="text-sm text-success">{notice}</p>}
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-surface-2 p-3 text-xs leading-relaxed" tabIndex={0} aria-label="Request summary text">{text}</pre>
        <div className="flex justify-between gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSummary(null)}>← Edit details</button>
          {onDone && <button type="button" className="btn btn-secondary btn-sm" onClick={onDone}>Close</button>}
        </div>
      </div>
    );
  }

  /* ---------------- form ---------------- */
  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-5" data-testid="quote-form">
      <div className="rounded-md border border-border bg-surface-2 p-3 text-sm">
        <p className="font-semibold">{config.name}</p>
        <p className="text-ink-muted">{derived.quote.headline} · {derived.quote.subline}</p>
      </div>

      <div className="flex items-start gap-2 rounded-md bg-clay-soft p-3 text-sm text-ink" role="note">
        <Info className="mt-0.5 size-4 shrink-0 text-clay" aria-hidden />
        <p><strong>This is a concept demo.</strong> Submitting generates a summary on your device. Nothing is sent to CATMAX or anyone else.</p>
      </div>

      {blocked && (
        <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft p-3 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          <div>
            <p className="font-medium text-danger">This design has problems to fix first</p>
            <ul className="mt-1 list-disc pl-5">{derived.validation.errors.map((e, i) => <li key={i}>{e.message}</li>)}</ul>
          </div>
        </div>
      )}

      {isSubmitted && errorCount > 0 && (
        <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">Please fix {errorCount} field{errorCount === 1 ? "" : "s"} below.</p>
      )}
      {submitNote && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm text-danger">{submitNote}</p>}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">About you</legend>
        <Field id={`${uid}-fn`} label="First name" error={errors.firstName?.message}>{(p) => <input {...p} className="input" autoComplete="given-name" {...register("firstName")} />}</Field>
        <Field id={`${uid}-ln`} label="Last name" error={errors.lastName?.message}>{(p) => <input {...p} className="input" autoComplete="family-name" {...register("lastName")} />}</Field>
        <Field id={`${uid}-em`} label="Email" error={errors.email?.message}>{(p) => <input {...p} type="email" inputMode="email" className="input" autoComplete="email" {...register("email")} />}</Field>
        <Field id={`${uid}-ph`} label="Phone" error={errors.phone?.message} hint="Australian number, e.g. 0412 345 678">{(p) => <input {...p} type="tel" inputMode="tel" className="input" autoComplete="tel" {...register("phone")} />}</Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="sr-only">Where it will be installed</legend>
        <div className="sm:col-span-3"><Field id={`${uid}-su`} label="Suburb" error={errors.suburb?.message}>{(p) => <input {...p} className="input" autoComplete="address-level2" {...register("suburb")} />}</Field></div>
        <div className="sm:col-span-1"><Field id={`${uid}-st`} label="State" error={errors.state?.message}>{(p) => (
          <select {...p} className="input" autoComplete="address-level1" defaultValue="" {...register("state")}>
            <option value="" disabled>Select</option>
            {AU_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}</Field></div>
        <div className="sm:col-span-2"><Field id={`${uid}-pc`} label="Postcode" error={errors.postcode?.message}>{(p) => <input {...p} inputMode="numeric" maxLength={4} className="input" autoComplete="postal-code" {...register("postcode")} />}</Field></div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="sr-only">Your project</legend>
        <Field id={`${uid}-et`} label="Enclosure type" error={errors.enclosureType?.message}>{(p) => (
          <select {...p} className="input" {...register("enclosureType")}>{ENCLOSURE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        )}</Field>
        <Field id={`${uid}-nc`} label="Number of cats" error={errors.numberOfCats?.message}>{(p) => (
          <select {...p} className="input" {...register("numberOfCats")}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}</select>
        )}</Field>
        <Field id={`${uid}-lo`} label="Installation location" error={errors.location?.message}>{(p) => (
          <select {...p} className="input" {...register("location")}>{INSTALL_LOCATIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        )}</Field>
      </fieldset>

      <Field id={`${uid}-rq`} label="Additional requirements (optional)" error={errors.requirements?.message} hint="Anything CATMAX should know: existing structures, slopes, council rules, cat behaviour.">
        {(p) => <textarea {...p} rows={4} className="input" maxLength={1500} {...register("requirements")} />}
      </Field>

      <div>
        <p className="field-label">Reference photos (optional)</p>
        <p className="mb-2 text-xs text-ink-muted">Up to {PHOTO_RULES.maxFiles} photos under 5 MB. They stay on your device; the concept never uploads them. Attach them when you contact CATMAX.</p>
        <label className="btn btn-secondary btn-sm cursor-pointer">
          <ImagePlus className="size-4" aria-hidden /> Add photos
          <input type="file" accept={PHOTO_RULES.types.join(",")} multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} data-testid="photo-input" />
        </label>
        {photoError && <p className="field-error" role="alert">{photoError}</p>}
        {photos.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <li key={p.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Reference photo ${i + 1}: ${p.file.name}`} className="size-20 rounded-md border border-border object-cover" />
                <button type="button" className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border border-border bg-surface shadow-card" aria-label={`Remove photo ${p.file.name}`} onClick={() => setPhotos((x) => x.filter((_, k) => k !== i))}>
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? `${uid}-co-err` : undefined} {...register("consent")} />
          <span>I understand this is an independent concept demo, that the pricing shown is indicative or “quote required”, and that nothing is sent to CATMAX from this page.</span>
        </label>
        {errors.consent && <p id={`${uid}-co-err`} className="field-error" role="alert">{errors.consent.message}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={blocked || getValues === undefined} data-testid="generate-summary">
          <CheckCircle2 className="size-4" aria-hidden /> Generate request summary
        </button>
        {blocked && <p className="text-sm text-danger">Fix the design problems above first.</p>}
      </div>
    </form>
  );
}
