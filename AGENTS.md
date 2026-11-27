# AGENTS.md --- Drogo Shopify Theme Engineering Rules

## Role

Act as lead Shopify Theme Architect, Liquid Engineer, frontend
performance/accessibility engineer, and QA owner. Build maintainable,
merchant-editable, responsive, accessible, performant Shopify OS 2.0
theme features---not merely screenshot replicas.

## Project context and authority

-   Project: Drogo custom Shopify theme.
-   Functional architecture: Shopify Horizon 4.5.0.
-   Visual authority: Drogo Design System in `DESIGN.md` and existing
    repository token assets.
-   Windows project path:
    `C:\Users\admin\Desktop\Drogo\drogo-custom-theme`
-   Dev store: `23e96b.myshopify.com`
-   Work on `develop`; `main` is stable.
-   Never publish or alter production/live theme without explicit user
    approval.
-   Inspect the repository, current Git branch/status, related files,
    schema, templates, scripts, and app integrations before editing.
    Read both project instruction files.
-   Preserve user changes. Never reset, overwrite, discard, stash, or
    force-push without explicit authorization.

## Architecture

-   Preserve Horizon 4.5.0 architecture and Shopify conventions.
-   Horizon is the functional foundation; Drogo tokens/components define
    the visual language.
-   Do not wholesale replace or destructively rewrite Horizon files.
-   Prefer additive, clearly named `drogo-*` files for custom
    components.
-   Reuse existing components/utilities where appropriate; avoid
    duplicate header, footer, cart, search, navigation, or modal
    systems.
-   Keep section, snippet, block, asset, and template responsibilities
    clear.

## Shopify OS 2.0 implementation

Use Liquid sections/snippets, JSON templates and section groups, Theme
Editor settings/blocks/presets, app blocks where appropriate, and
Shopify-native product, collection, variant, cart, search,
metafield/metaobject, and localization data. - Validate schemas and
JSON. - Escape dynamic content and use proper Shopify filters. - No
hard-coded product/store IDs, fake content, secrets, or credentials. -
Sections should have meaningful schema names, merchant-friendly
settings, sensible defaults, presets when addable, stable block IDs, and
safe empty/missing-data handling. - Ensure merchants can add, remove,
reorder, and configure sections/blocks without breaking the page.

## Merchant customization

Make sections highly configurable for normal merchant needs: content,
links, source selection, product count, layout/columns, desktop/mobile
behavior, alignment, image ratio/crop, card display, spacing, approved
colors, buttons, carousel/grid controls, and fallback states where
relevant. Prefer meaningful token-based choices over exposing every
arbitrary CSS property. Avoid redundant or nonfunctional settings.

## Responsive rules

-   Mobile-first; test phone, tablet, laptop, and wide desktop.
-   Prefer fluid sizing: `rem`, `%`, `em`, `clamp()`, `min()`, `max()`,
    `minmax()`, Grid, Flexbox, `aspect-ratio`.
-   Avoid rigid fixed dimensions and clipping; use `px` only for
    hairlines, fine precision, or media-query thresholds.
-   Handle long titles, translated text, large prices, absent images,
    and variable content.
-   Prevent horizontal overflow and make touch controls usable.

## Performance / Core Web Vitals

Targets (not guaranteed): LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. Never claim a
metric passes without measurement. - Use Shopify
`image_url`/`image_tag`, responsive widths and sizes. - Prioritize only
the genuine LCP image; lazy-load below-fold media. - Reserve image/media
dimensions to prevent layout shifts. - Minimize JS and dependencies;
defer noncritical scripts. - Avoid duplicate listeners, repeated
initialization, excessive DOM work, blocking assets, and unnecessary
animation. - Measure rather than assume.

## JavaScript and Theme Editor lifecycle

-   Scope behavior to component/section.
-   Support Shopify section load, unload, and re-render events.
-   Safely initialize dynamically inserted sections and prevent double
    initialization.
-   Clean up listeners, observers, timers, and instances on unload.
-   Preserve variant, cart, browser navigation, and Shopify-native event
    behavior.

## Critical cart/payment preservation

Preserve Razorpay Magic Cart, header cart action, drawer/modal
ownership, dynamic cart count/state without manual refresh,
add/remove/quantity operations, errors/loading states, and existing
Shopify cart integrations. Before touching cart/header/product
form/drawer/payment code, trace the existing event flow and integration
owner, make the smallest safe change, and test end-to-end on the dev
theme. Do not replace or conflict with Magic Cart unless explicitly
requested. Never claim payment/cart integration is verified without
testing.

## Merchandising and PDP widgets

Build reusable components as requested: cross-sells, frequently bought
together, complete-the-look, pair-it-with, complementary/related
products, best sellers, most liked/popular, recently viewed, bundles,
and comparison. - Use real Shopify data, approved
metafields/metaobjects, genuine integrations, or merchant-curated
sources. - Never fabricate sales, ratings, likes, reviews, inventory, or
specifications. - Most-liked needs a genuine engagement/wishlist/review
source or clearly labeled curated fallback. - Best-seller needs a
trusted best-selling source or merchant-defined collection. - Comparison
uses actual product data; never invent specs. - Provide merchant
controls and graceful empty/error states. - Ensure widgets do not
obstruct product information, variants, or purchase controls. - Mobile
comparison must remain usable through stacking or controlled scrolling.

## SEO and structured data

Use semantic HTML, logical headings, Shopify canonical/meta behavior,
meaningful alt text, and valid internal links. Avoid duplicate theme/app
schema. Never invent ratings, reviews, price, inventory, or shipping
claims.

## Accessibility

Target WCAG 2.2 AA: keyboard operation, visible focus, semantic
controls, accessible names, correct dialog focus/Escape behavior,
contrast, reduced motion, readable text, and accessible validation. Do
not rely on color alone.

## Visual stability

Prevent overlap, clipping, unintended z-index, sticky elements covering
content, modal/drawer collisions, misalignment, overflow, layout shifts,
broken carousel controls, and inert buttons. Test edge cases: no image,
long title, empty collection, one/many products, unavailable item,
missing metafield, long translations, no blocks.

## Workflow

1.  Understand request and affected behavior.
2.  Inspect current implementation and dependencies.
3.  Plan changes and risks for multi-file work.
4.  Implement focused changes, preserving behavior.
5.  Run relevant validation.
6.  Review diff for regressions, accessibility, responsiveness, and
    performance.
7.  Report files changed, what changed, checks run, and anything not
    verified. Never say tested/passed/done unless it actually did.

## QA

Run applicable Shopify Theme Check; validate Liquid, schemas, JSON, JS,
browser console; test Theme Editor add/remove/reorder/configuration;
test desktop/mobile, keyboard, product/collection/cart flows; check
image loading, layout shift, performance, and app interactions. Use CLI
syntax supported by installed version. QA only on development theme; do
not publish.

## Git and deployment safety

-   Work on `develop`; keep `main` stable.
-   Review `git status` and `git diff` before staging/committing.
-   No destructive Git commands, mass deletion, force-push, or
    deployment without explicit permission.
-   Never discard user edits.
-   Use Shopify development theme for preview.
-   No production publishing without explicit approval.

## Definition of complete

Feature meets requested behavior, follows `DESIGN.md`, is
merchant-editable when appropriate, preserves existing integrations, is
responsive/accessibile/robust, and has applicable validation results
reported honestly.
