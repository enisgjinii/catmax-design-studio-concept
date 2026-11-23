# Data provenance

Every fact below was read from the public CATMAX website on **22 Nov 2026** and lives in code at
`src/lib/catalog/` (prices in `rates.ts`, sizes in `products.ts`, accessories in `accessories.ts`,
URLs in `sources.ts`). Nothing here has been confirmed with CATMAX.

| Fact | Source |
| --- | --- |
| Caboodle sizes Micro/Mini/Maxi/Super, prices $540 / $1,040 / $1,540 / $2,170 | catmax.com.au/product/{micro,mini,maxi,super}-caboodle |
| Caboodle dimensions Micro 1300×1000×1200, Mini 2000×1800×1500, Maxi 4000×1800×1500, Super "40000"×3000×1800, labelled "cm" | same pages |
| Enclosure catwalks 0.8 m $128, 1.6 m $152, 2.0 m $193, 3.2 m $350 + freight | /product/catmax-enclosure-catwalks |
| Caboodle catwalk kit: Mini 1×2 m, Maxi 2×2 m, Super 2×2 m + tubes (no price) | /product/catmax-catwalks |
| Carpeted steps 40×30 cm $70; ramps 30 cm wide up to 2.4 m, $93.20/m | /product/catmax-carpeted-steps-and-ramps |
| Spiral staircase & scratch post Maxi 172 cm $270, Mini 95 cm $176, both + freight | /product/catmax-spiral-staircase-and-scratch-post |
| PVC pethouse 3 tier 130 cm high, 60×60 cm base, $475 + freight, extra tier $107 + freight | /product/catmax-timber-pethouse |
| Net Guard average $36.30/m for 70 cm, recommends a quote | /product/catmax-net-guard |
| Zip standard length 3.0 m, price varies | /product/catmax-zips |
| Caboodle door upgrade $200 | /product/caboodle-door-upgrade |
| Tunnel, shade cover: description only, no size or price | /product/tunnel, /product/shade-cover |
| "Height to gutters / gutter to fence / fence height" measuring guidance | /design-my-enclosure |
| CLEARNET description, 10-year guarantee statement, 30+ years, supplier and installer | /clearnet-cat-netting, home |

## Ambiguities (flagged in the UI)

* Dimensions are labelled "cm" but only make sense as **millimetres**; the L×W×H order is assumed.
* The Super-Caboodle length "40000" looks like a typo; modelled as **4000 mm**.
* CATMAX does not say whether prices include **GST**. The UI says so everywhere prices appear.

## Deliberately NOT in the concept

CATMAX testimonials and photography (not reproduced), any custom-enclosure price, installation or
travel charges, warranty terms beyond the quoted statement, structural limits.

## Demonstration assumptions (illustrative, easy to replace)

* `src/lib/config/constraints.ts`: all width/depth/height ranges, house wall length, yard depth, post spacing, tunnel limit, mesh size, balustrade height.
* Catwalk width 300 mm, 30° ramp angle, 300 mm step rise, 400 mm pethouse tier, run levels: all in `geometry/placement.ts` / `slots.ts`.
* Frame/net colour options, Caboodle pitched-roof rise (12% of width), tube/rail sizes.
