import { captureScene } from "@/components/scene/capture";
import type { QuoteRequestSummary } from "@/lib/quote/summary";
import { buildPdf } from "./pdf";

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const downloadText = (text: string, filename: string, type = "text/plain"): void =>
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);

/** Builds and downloads the PDF. The 3D screenshot is optional: a failed capture never blocks the export. */
export async function downloadPdf(summary: QuoteRequestSummary): Promise<void> {
  const shot = captureScene();
  const doc = await buildPdf({ summary, screenshot: shot });
  downloadBlob(doc.output("blob"), `catmax-concept-${summary.reference}.pdf`);
}
