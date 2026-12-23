# M6 — Shopify Theme Image Performance Optimization

## Scope and preservation

This pass changes image delivery attributes, Shopify CDN widths, and responsive source selection only. It does not change section order, templates, settings schemas, content, typography, spacing, colors, media composition, animations, checkout, or cart behavior. No Shopify-managed JSON template or settings file was modified.

The hero implementation was audited and left intact: it already has separate desktop and mobile sources, responsive candidates, reserved media dimensions, and priority handling for the first slide. No Lighthouse report or Chrome Performance trace was present in the project, so the expected benefits below are source-based and are not measured performance claims.

## Issues found and optimizations applied

| File | Before | After |
| --- | --- | --- |
| `sections/drogo-custom-header.liquid` | Header logos had no `sizes`; several mobile drawer and quick-link images had limited or missing responsive sizing. | Added logo display-size hints; sized drawer promos, feature/quick-link icons, category tiles, and menu icons to their CSS boxes. Mobile category and combo images now offer candidates for high-density screens. Existing lazy drawer loading is preserved. |
| `sections/drogo-product-page.liquid` | Every product image in the gallery was eager and high priority. Gallery images had no responsive candidate list. Thumbnail and several small configured icons requested larger fixed images than their displayed boxes required. | Only the selected gallery image is eager/high priority; other gallery images are lazy/auto. Added responsive gallery and thumbnail candidates, including enough thumbnail resolution for the configured maximum width at high DPR. Added display-aware sizes to benefit, payment, support, highlight, and combo icons. Video, external video, model, gallery selection, and zoom markup remain unchanged. |
| `sections/drogo-product-series-card.liquid` | Card and variant images used fixed-width sources without a complete responsive set. | Added responsive candidates and display sizes for the card image and variant swatches; raised the fallback resolution so it remains clear on wide/high-DPR cards. |
| `snippets/drogo-product-series-card.liquid` | The shared collection card used a fixed candidate ceiling and did not accept caller-specific loading priority or sizes. Variant changes removed responsive source information. | Added optional loading, priority, and sizes arguments, responsive card and swatch candidates, and a higher-resolution fallback. Defaults preserve lazy loading outside the collection grid. |
| `assets/drogo-product-series.js` | Selecting a card color replaced its image with one fixed URL and removed responsive sizing. | Variant image preloading and replacement now carry `srcset` and `sizes`; hover preloading remains low priority and selection remains high priority. The existing request cache and variant interaction are preserved. |
| `sections/main-collection.liquid` | Collection cards inherited generic sizes and loading behavior that did not reflect the configured grid/sidebar widths. | Generates `sizes` from full-width/container settings and desktop, tablet, and mobile column counts. The first two card images load eagerly, with the first marked high priority; later images remain lazy. |
| `sections/drogo-shoppable-reels.liquid` | Lazy reel posters, brand marks, and product images did not request asynchronous decoding. | Added `decoding="async"` while keeping lazy loading, poster assignment, and existing video behavior intact. The poster URL is supplied dynamically and may be external, so it was not rewritten as a Shopify CDN URL. |
| `snippets/dch-mega-category-grid.liquid` | Menu category images requested 500px versions for 76px tiles. | Requests are sized to the 76px tile with candidates through 240px for high-DPR displays. |
| `snippets/dch-mega-chair-tabs.liquid` | Chair-card images requested 360px versions for 82px boxes. | Added candidates sized to the 82px box through 246px. |
| `snippets/dch-mega-combo-content.liquid` | Combo images had a 700px source but no `srcset` or `sizes`. | Added responsive candidates and a 230px display-size hint. |
| `snippets/dch-mega-link-columns.liquid` | Mini-promo images were fixed at 360px; quick-link and icon-text images lacked candidate sizing. | Added candidates and grid-aware sizes for promo images, including the two-column “More” layout. Quick-link icons are sized to 42px and icon-text images to 32px. |
| `snippets/dch-mega-product-grid.liquid` | Product images requested 640px versions for 84px cards. | Added candidates sized to the 84px box through 252px. |
| `snippets/dch-mega-promo-grid.liquid` | Promo images lacked candidates and responsive display sizing. | Offer artwork now uses the configured desktop card width in `sizes`; promo cards use grid-aware sizes and candidates through 900px. |

## Expected benefits

- The PDP avoids eagerly fetching every gallery image before a shopper selects it.
- Browsers can choose image widths closer to the rendered box size and device pixel ratio on product cards, collection grids, menus, and PDP icons.
- Collection images below the first two cards remain deferred while the likely initial product images get appropriate priority.
- Variant changes continue to use the existing preload flow while allowing the browser to select a size for the changed image.
- Smaller menu and icon images should use less transfer than the previous fixed 360–700px requests in their small display boxes.

These are expected effects from the source changes. No Lighthouse score, LCP delta, transfer-size reduction, or field-performance improvement is claimed without a browser measurement.

## Risks and compatibility notes

- `sizes` estimates follow the existing CSS and theme settings. A browser preview across representative desktop and mobile viewports is still useful for confirming the rendered choice, especially for merchant-adjusted collection layouts.
- Shopify CDN transformations provide the responsive candidates. The largest candidates only become network requests when the browser selects them; adding candidates does not itself download all variants.
- Product card swatch changes now set responsive sources after the existing preload resolves. The current high-priority selected-variant path and request-id guard remain in place.
- Reel poster URLs are API-supplied and may not be Shopify-hosted; rewriting them could break external sources.
- `shopify theme check` reports existing repository warnings, including `LiquidComplexity` in `sections/drogo-product-page.liquid` and `ExcessiveSettingsCount` in `sections/main-collection.liquid`. The repository was not warning-free before this pass, and this document does not assert those warnings are pre-existing without a clean baseline run.

## Validation

- `git diff --check`: passed.
- JavaScript syntax: `node --check assets/drogo-product-series.js` — passed.
- Shopify Theme Check: passed with exit code 0; 500 files inspected, 77 warnings across 58 files, and no errors. Warnings include `LiquidComplexity` in `sections/drogo-product-page.liquid` and `ExcessiveSettingsCount` in `sections/main-collection.liquid`.
- Liquid validation: covered by Shopify Theme Check; no separate Liquid parser is installed.
- JSON templates/settings: unchanged.
- Browser visual/Lighthouse/Chrome trace comparison: not run; no reports or trace were available in the project.

## Remaining opportunities

- Measure the storefront with Lighthouse or Chrome Performance on the same representative desktop and mobile pages before reporting numeric results.
- If the reel data source can provide Shopify CDN poster URLs or responsive poster candidates, the poster path can be revisited without changing video playback behavior.
- Recheck transformed image choices in the storefront after merchant-specific width/column settings are applied.

## Lighthouse follow-up

The supplied desktop and mobile Lighthouse 13.6 reports were generated on the homepage preview on December 23, 2026. The desktop run scored 0.88 performance with 1.8 s LCP; the mobile run scored 0.73 with 4.6 s LCP. The mobile report's “Improve image delivery” audit estimated 62 KiB in savings: about 31 KiB for the hero and 32 KiB across two product-series cards. The hero request is already discoverable, eager, and marked high priority. Its reported 720px source versus 515px display estimate does not account clearly for the report's 1.75 device scale factor, so the hero source was left unchanged to avoid reducing high-density image quality.

The two product-series cards used the generic `46vw` size hint even though their rendered width is constrained by section settings and the two-card mobile layout. Product-series and recommended-product cards now receive `sizes` values computed from their configured mobile/desktop widths, card scale, gap, and full-width setting. A 336px CDN candidate was added so a phone browser can select a width closer to the approximately 320–340 physical pixels required by a 183–193 CSS-pixel card at the report's device scale. Variant image preloading uses the same additional 336px and 400px candidates.

The mobile report also identified unused JavaScript from Amplitude and Razorpay app scripts. Those scripts are injected by the storefront/apps and affect analytics and Magic Checkout behavior, so this theme-only pass leaves their loading untouched. The reports show the LCP request delay and TTFB together account for substantially more time than the hero transfer; improving those requires fresh storefront measurements and investigation of app/theme bootstrap and server response. The report results above are baseline measurements; no post-change Lighthouse run has been performed, so no improvement is claimed yet.

Validation after this follow-up: Shopify Theme Check passes across 500 files with 77 warnings and no errors; `git diff --check` and `node --check assets/drogo-product-series.js` pass.

## Collection Lighthouse follow-up

The supplied collection reports target `/collections/all-products` on December 23, 2026. Desktop scored 0.88 Performance, 0.86 Accessibility, 0.96 Best Practices, 0.69 SEO, and 0.75 Agentic Browsing. Mobile scored 0.70 Performance, 0.86 Accessibility, 0.96 Best Practices, 0.69 SEO, and 0.75 Agentic Browsing. Desktop LCP was 1.8 s; mobile LCP was 4.8 s. Best Practices was left untouched because it already exceeds the requested threshold.

### Changes applied

- The first collection card image is now explicitly preloaded through Shopify's `image_tag` while retaining eager loading and high fetch priority. Later cards keep lazy loading.
- Collection filtering, sorting, and infinite-scroll behavior moved from an inline section script into the cached, deferred `assets/drogo-main-collection.js` asset. The script cleans up listeners, requests, and observers when Shopify unloads a section, and can initialize again after an editor reload.
- Added an accessible name to the collection sort select. In the Shopify preview host, the preview-injected `#PBarNextFrame` iframe receives a descriptive title for the frame-title audit.
- Corrected the low-contrast theme defaults identified by the report: product-card CTA, discount, feature text, compare price, blog date/excerpt, View All link, collection secondary text, and Why Choose card text. Existing collection/footer settings were updated so the active template uses the corrected values too.
- Product-card swatch controls now have 24px hit areas while keeping their visible color dots compact; keyboard focus is visible.
- Removed an explicit article-card accessible name that hid the card's other visible text from its accessible name calculation.

### Report findings intentionally left to their source

- SEO's failing `is-crawlable` audit comes from Shopify's `noindex,nofollow` preview response. Removing that protection would expose a development theme to indexing, so the preview configuration was not changed. Run SEO Lighthouse against the public canonical storefront URL for a meaningful production score.
- Agentic Browsing failures also reflect preview behavior and third-party storefront tooling. The collection sort control and preview frame issues identified in the report were addressed where theme code can safely name them.
- Best Practices scored 0.96 on both reports and was not changed. Console errors and failed cache headers came from Shopify preview/app requests.
- Mobile's long main-thread work and unused-script findings include Shopify Web Pixels, analytics/session replay, and Razorpay Magic Checkout. These scripts affect measurement and payment behavior; they were not delayed or removed in this theme-only pass.
- The reports' image-byte savings estimate conflicted with the reported device scale factor and rendered widths, so no additional image downscaling was applied without verifying the actual storefront image choice.

### Validation and measurement status

- `shopify theme check --path . --json`: exit code 0, 500 files inspected, 77 warnings, 0 errors. The warning count matches the repository's documented baseline.
- `node --check assets/drogo-main-collection.js` and `node --check assets/drogo-product-series.js`: passed.
- A post-change Lighthouse run was not available in this workspace. No score improvement is claimed; re-run the same desktop and mobile collection audits after deploying the preview changes, and use the public canonical URL for SEO.
