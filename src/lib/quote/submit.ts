import type { QuoteRequestSummary } from "./summary";

/**
 * Submission seam. The concept ships with a preview-only implementation that transmits nothing.
 * A real integration (CATMAX CRM, email service, etc.) would implement `QuoteSubmitter` and be
 * enabled ONLY with both environment variables below, after CATMAX has authorised it:
 *
 *   NEXT_PUBLIC_CATMAX_QUOTE_ENDPOINT   – the HTTPS endpoint CATMAX provides
 *   NEXT_PUBLIC_CATMAX_QUOTE_AUTHORISED – must equal "yes"
 *
 * Uploaded photos are never read or transmitted by the concept.
 */
export type SubmitResult = { kind: "preview-only" } | { kind: "sent"; receipt: string } | { kind: "failed"; message: string };

export interface QuoteSubmitter {
  readonly id: string;
  /** True only when the implementation really sends data off the device. */
  readonly transmits: boolean;
  submit(summary: QuoteRequestSummary): Promise<SubmitResult>;
}

export const previewOnlySubmitter: QuoteSubmitter = {
  id: "preview-only",
  transmits: false,
  async submit() {
    return { kind: "preview-only" };
  },
};

export function httpSubmitter(endpoint: string): QuoteSubmitter {
  return {
    id: "http",
    transmits: true,
    async submit(summary) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(summary),
        });
        if (!res.ok) return { kind: "failed", message: `The server responded with ${res.status}.` };
        const data = (await res.json().catch(() => ({}))) as { receipt?: string };
        return data.receipt ? { kind: "sent", receipt: String(data.receipt) } : { kind: "failed", message: "The server did not confirm receipt." };
      } catch {
        return { kind: "failed", message: "The request could not be sent." };
      }
    },
  };
}

export function getSubmitter(): QuoteSubmitter {
  const endpoint = process.env.NEXT_PUBLIC_CATMAX_QUOTE_ENDPOINT;
  const authorised = process.env.NEXT_PUBLIC_CATMAX_QUOTE_AUTHORISED === "yes";
  return endpoint && authorised && /^https:\/\//.test(endpoint) ? httpSubmitter(endpoint) : previewOnlySubmitter;
}
