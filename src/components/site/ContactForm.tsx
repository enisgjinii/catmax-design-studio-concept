"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Info } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { type ContactInput, contactSchema } from "@/lib/quote/contact-schema";
import { AU_STATES } from "@/lib/quote/request-schema";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={`${id}-e`} role="alert" className="field-error">{message}</p> : null;
}

export function ContactForm() {
  const uid = useId();
  const [done, setDone] = useState<ContactInput | null>(null);
  const [copied, setCopied] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitted } } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", postcode: "", message: "", consent: false as unknown as true },
  });
  const count = Object.keys(errors).length;

  if (done) {
    const text = `Message preview (not sent)\nFrom: ${done.name} <${done.email}>\nLocation: ${done.state} ${done.postcode}\nTopic: ${done.topic}\n\n${done.message}`;
    return (
      <div className="space-y-4" data-testid="contact-preview">
        <div ref={(el) => el?.focus()} tabIndex={-1} role="status" className="rounded-md border border-warn/40 bg-warn-soft p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-warn"><Info className="size-4" aria-hidden />Demo preview. Your message has not been sent.</p>
          <p className="mt-1">This concept has no backend and doesn’t contact anyone. Copy the text below and send it to CATMAX yourself if you wish.</p>
        </div>
        <pre className="whitespace-pre-wrap rounded-md border border-border bg-surface-2 p-4 text-sm" tabIndex={0} aria-label="Message preview">{text}</pre>
        <div className="flex gap-2">
          <button className="btn btn-secondary btn-sm" type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } }}><Copy className="size-4" aria-hidden />{copied ? "Copied" : "Copy message"}</button>
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => { setDone(null); setCopied(false); }}>← Edit</button>
        </div>
      </div>
    );
  }

  const err = (k: keyof ContactInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof ContactInput, id: string) => ({ id, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${id}-e` : undefined });

  return (
    <form noValidate onSubmit={handleSubmit((v) => { setDone(v); })} className="space-y-4" data-testid="contact-form">
      {isSubmitted && count > 0 && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">Please fix {count} field{count === 1 ? "" : "s"} below.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="field-label" htmlFor={`${uid}-n`}>Name</label><input className="input" autoComplete="name" {...a("name", `${uid}-n`)} {...register("name")} /><FieldError id={`${uid}-n`} message={err("name")} /></div>
        <div><label className="field-label" htmlFor={`${uid}-e`}>Email</label><input type="email" inputMode="email" className="input" autoComplete="email" {...a("email", `${uid}-e`)} {...register("email")} /><FieldError id={`${uid}-e`} message={err("email")} /></div>
        <div><label className="field-label" htmlFor={`${uid}-s`}>State</label><select className="input" defaultValue="" {...a("state", `${uid}-s`)} {...register("state")}><option value="" disabled>Select</option>{AU_STATES.map((s) => <option key={s}>{s}</option>)}</select><FieldError id={`${uid}-s`} message={err("state")} /></div>
        <div><label className="field-label" htmlFor={`${uid}-p`}>Postcode</label><input inputMode="numeric" maxLength={4} className="input" autoComplete="postal-code" {...a("postcode", `${uid}-p`)} {...register("postcode")} /><FieldError id={`${uid}-p`} message={err("postcode")} /></div>
      </div>
      <div><label className="field-label" htmlFor={`${uid}-t`}>Topic</label><select className="input" defaultValue="" {...a("topic", `${uid}-t`)} {...register("topic")}><option value="" disabled>Choose a topic</option><option value="quote">A custom enclosure quote</option><option value="caboodle">A Caboodle</option><option value="accessories">Accessories</option><option value="other">Something else</option></select><FieldError id={`${uid}-t`} message={err("topic")} /></div>
      <div><label className="field-label" htmlFor={`${uid}-m`}>Message</label><textarea rows={5} className="input" {...a("message", `${uid}-m`)} {...register("message")} /><FieldError id={`${uid}-m`} message={err("message")} /></div>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" aria-invalid={!!errors.consent} {...register("consent")} /><span>I understand this is a concept demo and my message will not be sent anywhere.</span></label>
        <FieldError id={`${uid}-c`} message={err("consent")} />
      </div>
      <button className="btn btn-primary" type="submit" data-testid="contact-submit">Preview message</button>
    </form>
  );
}
