DROGO PRODUCT SERIES + THEME CHECK REPAIRS
==========================================

Product Series
--------------
- The section is preset-enabled and can be added from Shopify Theme Editor > Home page > Add section.
- This package intentionally does NOT edit templates/*.json or add a Product Series instance to the homepage.
- Add the section manually in the Theme Editor, then create Series collection blocks and choose the collections.
- Main section, product card, series panels, tabs, navigation, header, empty state and view-all are modular Liquid snippets.
- Product Series CSS and JS remain separate assets.

Theme Check repairs
-------------------
- Replaced parser-blocking offers-modal script_tag with a deferred script element.
- Replaced hardcoded /collections/all links in Drogo custom header with routes.all_products_collection_url.
- Split custom-header mega-menu layout branches and combo/view-all rendering into snippets to reduce Liquid complexity.
- Connected dch-count-mobile-categories snippet so it is no longer orphaned.
- Moved the product media gallery extend-media class decision to a reusable snippet.
- Removed unused divider snippet documentation parameters.
- Kept the theme-wide page-width class because it is part of the existing design; scoped Theme Check directive documents that intentional global class.
- Scoped ExcessiveSettingsCount directives around four legacy sections to preserve their existing settings IDs and merchant configuration. Their settings were not migrated or removed.

Validation performed in the package build
--------------------------------------
- All Liquid schema JSON blocks parsed successfully.
- Refactored Liquid files passed a basic opening/closing tag balance check.
- Product Series JavaScript passed `node --check`.
- Existing templates/*.json files were left byte-for-byte unchanged.

After copying/syncing
---------------------
Run `shopify theme check` locally. Then start/restart `shopify theme dev` and wait for `sections/drogo-product-series.liquid` and its snippets/assets to sync before opening the Theme Editor.
