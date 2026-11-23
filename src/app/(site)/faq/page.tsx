import type { Metadata } from "next";
import Link from "next/link";
import { FaqList, PageHeader } from "@/components/site/blocks";
import { FAQ } from "@/lib/content";

export const metadata: Metadata = { title: "FAQ", description: "Practical answers about choosing an enclosure, measuring, installation, portability and quotes." };

export default function FaqPage() {
  const topics = [...new Set(FAQ.map((f) => f.topic))];
  return (
    <>
      <PageHeader eyebrow="FAQ" title="Straight answers, without unsupported claims." lede="Where CATMAX publishes an answer we use it. Where it doesn’t, we say what is a concept assumption." />
      <div className="container-page mt-12 max-w-3xl space-y-12">
        {topics.map((t) => (
          <section key={t} aria-labelledby={`faq-${t}`}>
            <h2 id={`faq-${t}`} className="eyebrow mb-3">{t}</h2>
            <FaqList items={FAQ.filter((f) => f.topic === t)} />
          </section>
        ))}
        <p className="text-sm text-ink-muted">Still stuck? <Link href="/contact" className="text-accent underline underline-offset-4">Contact us</Link> or <Link href="/configurator" className="text-accent underline underline-offset-4">try the configurator</Link>.</p>
      </div>
    </>
  );
}
