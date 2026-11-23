import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/motion/Motion";
import { EnclosureCard, PageHeader, SectionHead } from "@/components/site/blocks";
import { ENCLOSURE_PRODUCTS } from "@/lib/catalog/products";

export const metadata: Metadata = { title: "Enclosures", description: "Browse custom backyard, patio, balcony and freestanding Caboodle enclosures and open each in the 3D configurator." };

export default function EnclosuresPage() {
  return (
    <>
      <PageHeader eyebrow="Enclosures" title="Choose the kind of space you’re starting with." lede="Every type opens straight into the configurator with a different structure, environment and set of compatible accessories.">
        <Link href="/configurator" className="btn btn-primary">Design your enclosure</Link>
      </PageHeader>
      <section className="container-page mt-12">
        <Reveal stagger={0.1} className="grid gap-5 sm:grid-cols-2">
          {ENCLOSURE_PRODUCTS.map((p) => <EnclosureCard key={p.slug} p={p} />)}
        </Reveal>
      </section>
      <section className="container-page mt-20">
        <SectionHead eyebrow="Not sure?" title="Questions CATMAX suggests you ask." lede="From CATMAX’s own guide to choosing an enclosure." />
        <ul className="mt-6 grid gap-x-10 gap-y-3 text-ink-muted sm:grid-cols-2">
          {["Will it be indoors or outdoors? Do you have a garden or backyard?", "How much space are you allotting?", "What does your cat enjoy: climbing, napping, playing?", "What level of access should your cat have to your home?", "Do you need it to be portable?", "Would you prefer to assemble it yourself?"].map((q) => (
            <li key={q} className="border-l-2 border-accent pl-4 text-sm">{q}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
