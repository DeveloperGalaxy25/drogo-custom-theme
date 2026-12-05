# Drogo PDP nested Theme Blocks migration

- `sections/drogo-product-page.liquid` now accepts native Theme Blocks via `@theme` and renders them inside the existing product form with `{% content_for 'blocks' %}`.
- PDP content blocks were moved to reusable `blocks/drogo-pdp-*.liquid` files.
- `drogo-pdp-trust-benefits` is the parent block and accepts up to 8 `drogo-pdp-trust-benefit` child blocks.
- The product template retains existing top-level block IDs/order and migrates the former three-slot benefits settings into three nested child blocks.
- Existing section settings, gallery markup, product form, variant/quantity logic, and PDP CSS/JS are retained.
