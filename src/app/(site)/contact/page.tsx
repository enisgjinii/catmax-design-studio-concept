import type { Metadata } from "next";
import { PageHeader, Source } from "@/components/site/blocks";
import { ContactForm } from "@/components/site/ContactForm";
import { CATMAX_CONTACT, SOURCE } from "@/lib/catalog/sources";

export const metadata: Metadata = { title: "Contact", description: "Contact CATMAX through its official channels, or preview a message in this independent concept." };

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Talk to CATMAX directly." lede="This concept can’t contact CATMAX for you. Use the official details, or draft a message here and copy it across." />
      <div className="container-page mt-12 grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <section aria-labelledby="official">
          <h2 id="official" className="eyebrow">Official CATMAX contact</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div><dt className="text-ink-muted">Phone</dt><dd className="text-lg font-medium">{CATMAX_CONTACT.phone}</dd></div>
            <div><dt className="text-ink-muted">Email</dt><dd className="text-lg font-medium">{CATMAX_CONTACT.email}</dd></div>
            <div><dt className="text-ink-muted">Address</dt><dd className="font-medium">{CATMAX_CONTACT.address}</dd></div>
          </dl>
          <p className="mt-5 text-sm text-ink-muted">CATMAX also offers a free information kit and appointments through its site. <Source href={SOURCE.contact}>catmax.com.au/contact</Source></p>
        </section>
        <section aria-labelledby="draft" className="rounded-lg border border-border bg-surface p-6">
          <h2 id="draft" className="text-lg font-semibold">Draft a message (demo)</h2>
          <p className="mb-5 mt-1 text-sm text-ink-muted">Validates your input and shows a preview. Nothing is sent.</p>
          <ContactForm />
        </section>
      </div>
    </>
  );
}
