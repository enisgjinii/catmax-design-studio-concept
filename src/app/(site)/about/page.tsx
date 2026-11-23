import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SectionHead, Source } from "@/components/site/blocks";
import { CATMAX_CONTACT, SOURCE } from "@/lib/catalog/sources";

export const metadata: Metadata = { title: "About", description: "What CATMAX offers, what this independent concept adds, and where each fact comes from." };

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="CATMAX makes the enclosures. This concept explores how customers could design them." lede="Everything about CATMAX below is taken from its public website and linked to its source. Everything about the configurator is an independent proposal." />
      <div className="container-page mt-14 grid gap-14 lg:grid-cols-2">
        <section>
          <SectionHead eyebrow="CATMAX" title="Safety and freedom for cats." />
          <div className="prose-calm mt-5 space-y-4">
            <p>CATMAX describes its mission as creating secure environments where cats can enjoy the outdoors without compromising their safety. It says it has over 30 years of experience, pioneered CLEARNET outdoor cat netting and custom-built enclosures, and acts as both supplier and installer. <Source href={SOURCE.home}>Source</Source></p>
            <p>Its range includes custom CLEARNET enclosures for backyards, verandas, balconies and other outdoor spaces; freestanding Caboodles in kit form; and accessories such as catwalks, steps, ramps, spiral staircases, pethouses, net guard, zips and an air tunnel. <Source href={SOURCE.howToChoose}>Source</Source></p>
            <p>CATMAX is based at {CATMAX_CONTACT.address} and lists agents throughout Australia. <Source href={SOURCE.contact}>Official contact page</Source></p>
          </div>
        </section>
        <section>
          <SectionHead eyebrow="This concept" title="A configurator, built to be judged." />
          <div className="prose-calm mt-5 space-y-4">
            <p>ANEN Builds prepared this concept to show how an interactive 3D configurator could fit CATMAX’s custom-product journey: customers see their space, test sizes and accessories, and arrive at a quote conversation with a precise brief.</p>
            <p>It is not endorsed by, connected to or deployed on CATMAX’s systems. Where CATMAX publishes a fact (a Caboodle size, an accessory price) the concept uses it and links the source. Where CATMAX does not, the concept says so and labels any assumption as illustrative.</p>
            <p><Link href="/demo" className="text-accent underline underline-offset-4">See what is implemented and what would need CATMAX’s input →</Link></p>
          </div>
        </section>
      </div>
    </>
  );
}
