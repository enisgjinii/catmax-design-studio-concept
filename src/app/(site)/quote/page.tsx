import type { Metadata } from "next";
import { PageHeader } from "@/components/site/blocks";
import { QuotePageClient } from "@/components/site/QuotePageClient";

export const metadata: Metadata = { title: "Request a quote", description: "Review your design and generate a quote request summary. Demo only: nothing is sent." };

export default function QuotePage() {
  return (
    <>
      <PageHeader eyebrow="Request a quote" title="Turn your design into a clear brief." lede="Enter your details to generate a summary and PDF. In this concept nothing is sent to CATMAX." />
      <div className="container-page mt-10"><QuotePageClient /></div>
    </>
  );
}
