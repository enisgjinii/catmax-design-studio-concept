import { SOURCE } from "@/lib/catalog/sources";

/** Facts taken from catmax.com.au, each with its source page. Nothing here is invented. */
export const VERIFIED_FACTS = [
  { value: "30+ years", label: "CATMAX describes itself as having over 30 years of experience", source: SOURCE.home },
  { value: "Supplier & installer", label: "CATMAX both supplies and installs its enclosures", source: SOURCE.home },
  { value: "Pre-stretched", label: "CLEARNET is heat-set and pre-stretched so it stays taut", source: SOURCE.clearnet },
  { value: "10-year guarantee", label: "CATMAX states a guarantee against stretch, sag and UV deterioration", source: SOURCE.clearnet },
] as const;

export const PROCESS = [
  { n: "01", title: "Choose your space", body: "Backyard, patio, balcony or a freestanding Caboodle. Each starts from a different structure, not the same box scaled." },
  { n: "02", title: "Shape it to fit", body: "Drag width, depth and height and watch posts, rails and netting rebuild live. Add the measurements CATMAX asks for, like the height to your gutters." },
  { n: "03", title: "Add the good stuff", body: "Catwalks, steps, ramps, spiral posts, pethouses and a net guard. Each snaps to a valid position and tells you why when it can’t." },
  { n: "04", title: "Request a quote", body: "Review a clear summary, export a PDF or share a link. CATMAX confirms the design and price after consultation." },
] as const;

export interface FaqItem {
  q: string;
  a: string;
  topic: "Choosing" | "Measuring" | "Installation" | "Quotes" | "This concept";
}

export const FAQ: FaqItem[] = [
  { topic: "Choosing", q: "Custom enclosure or Caboodle: which should I choose?", a: "CATMAX builds custom CLEARNET enclosures that are designed and installed for your space. A Caboodle is a freestanding cat run in kit form that you can set up yourself over a weekend and take down if you move. Think about your space, whether it needs to be portable and whether you want to assemble it yourself." },
  { topic: "Choosing", q: "Can my cat move between the house and the enclosure?", a: "Yes. For custom enclosures CATMAX can fit a cat flap. For a Caboodle, the Catmax air tunnel links it to the house so cats can come and go. Both are quoted individually in this concept." },
  { topic: "Choosing", q: "Which accessories work with which enclosure?", a: "The configurator only offers what fits. Catwalks, steps, ramps, spiral posts, pethouses, zips and a net guard work in all four enclosure types. The tunnel, shade cover and Caboodle catwalk kit are for Caboodles only." },
  { topic: "Measuring", q: "What should I measure for a custom enclosure?", a: "CATMAX asks for three rough measurements: the height to your gutters, the distance from the gutter to the fence and the height of the fence. Photos of the area help too. The configurator’s “Height to gutters” slider uses the same idea." },
  { topic: "Measuring", q: "How accurate are the dimensions in the configurator?", a: "Dimension ranges are demonstration limits chosen to keep the model sensible. They are not CATMAX engineering limits. Caboodle sizes use the dimensions listed on catmax.com.au, interpreted as millimetres; the Super-Caboodle length is ambiguous on that page and modelled as 4.0 m." },
  { topic: "Installation", q: "Who installs a custom enclosure?", a: "CATMAX describes itself as both supplier and installer. Custom enclosures are designed and installed by CATMAX after consultation, so the final design depends on a site visit." },
  { topic: "Installation", q: "Do I need approval for a balcony enclosure?", a: "Possibly. Owners corporations, landlords and councils have their own rules. This concept does not assess approvals, so check before you order." },
  { topic: "Quotes", q: "How much will my enclosure cost?", a: "CATMAX lists prices for Caboodles (Micro $540, Mini $1,040, Maxi $1,540, Super $2,170) and several accessories. Custom enclosures are individually quoted, so this concept shows “Custom quote required” rather than inventing a total. CATMAX does not state whether listed prices include GST." },
  { topic: "Quotes", q: "Is the PDF an official CATMAX quotation?", a: "No. It is a design summary from an independent concept, with the pricing status of each item. CATMAX would confirm design and pricing after consultation." },
  { topic: "This concept", q: "Does this concept send my details to CATMAX?", a: "No. There is no backend. Quote and contact forms validate your input and produce a summary on your device that you can download or copy. Nothing is transmitted, and photos you add never leave your browser." },
  { topic: "This concept", q: "Does a valid design mean it is structurally approved?", a: "No. The 3D view is a visualisation. Post spacing, rafters and fixings are schematic, and the tool makes no claim of structural approval." },
  { topic: "This concept", q: "Can I save or share my design?", a: "Yes. Designs save in your browser, and “Copy link” creates a versioned link that reopens exactly your design. You can also export the design as JSON. No account is needed." },
];

export const NAV = [
  { href: "/enclosures", label: "Enclosures" },
  { href: "/accessories", label: "Accessories" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;
