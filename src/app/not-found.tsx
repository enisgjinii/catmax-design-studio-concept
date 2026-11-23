import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="container-page grid min-h-[60dvh] place-content-center gap-4 py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display text-5xl">That page isn’t here.</h1>
      <p className="text-ink-muted">It may have moved, or the link may be mistyped.</p>
      <div className="flex justify-center gap-3"><Link href="/" className="btn btn-primary">Back to the concept</Link><Link href="/configurator" className="btn btn-secondary">Open the configurator</Link></div>
    </main>
  );
}
