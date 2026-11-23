import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Catmax Design Studio — independent concept",
    template: "%s · Catmax Design Studio concept",
  },
  description:
    "An independent concept by ANEN Builds: design a cat enclosure in 3D, see accessories in place and prepare a quote request. Not an official CATMAX product.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#111612" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <noscript>
          <style>{`.js-reveal{opacity:1!important}`}</style>
        </noscript>
        <a href="#main" className="sr-only-focusable btn btn-primary fixed left-3 top-3 z-[100]">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
