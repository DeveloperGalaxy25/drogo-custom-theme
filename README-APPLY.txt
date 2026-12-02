# Drogo theme patch — Product Series section

Apply these files to the same theme you uploaded (`theme(9).zip`), keeping the folder paths:

- `sections/drogo-product-series.liquid`
- `snippets/drogo-product-series-card.liquid`
- `assets/drogo-product-series.css`
- `assets/drogo-product-series.js`
- `snippets/dch-count-mobile-categories.liquid` (new helper)
- `sections/drogo-custom-header.liquid`
- `layout/theme.liquid`
- `templates/index.json`

Important: `templates/index.json` is a surgical edit. It retains the existing hero, trust badge, and category section data and their order, then adds the Product Series section after them. No header-group JSON or existing section settings were replaced.

The Product Series section is already registered with a Shopify `presets` entry and is added to the homepage template so it renders in the Theme Editor. In Customize, open the new section and select the collections in its Series collection blocks.

The patch also:
- Replaces the parser-blocking offers-modal `script_tag` with a deferred script.
- Replaces the three `/collections/all` hardcoded demo links with Shopify's routes object.
- Moves the mobile category-count loop into a helper snippet to reduce header Liquid complexity.
- Removes an unused assign from the product-series card snippet.

Validation performed locally: section schema JSON parsed, homepage JSON (after removing Shopify's leading comments) parsed, section/assets references checked, and product-series JavaScript passed `node --check`. Shopify CLI Theme Check was not available in this runtime, so run `shopify theme check` after applying.
