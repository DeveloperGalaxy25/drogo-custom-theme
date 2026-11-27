# Drogo Homepage Section Starters

This starter pack adds 14 minimal, Theme-Editor-discoverable homepage sections.
They are separate section files and do not replace Horizon's native sections.

## Install
1. Back up the current development theme.
2. Extract this ZIP into the theme root, preserving the `sections/` folder.
3. Start/sync your development theme:
   `shopify theme dev --store 23e96b.myshopify.com --path .`
4. In Customize > Home page > Add section, search for `Drogo:`.

## Included
- Hero
- Image banner
- Rich text
- Image + text
- Featured collection
- Collection list
- Multicolumn
- Testimonials
- FAQ
- Newsletter
- Blog posts
- Video
- Custom Liquid
- Promo grid

## Phase 1 scope
These are intentionally basic functional scaffolds. Each has a small schema, a preset,
responsive starter markup, and no complex animations or design-system dependency.
They are not automatically inserted into the homepage. Add only the sections you want
from Theme Editor and confirm each renders before we enhance it.

## Validation
All 14 section schema JSON payloads were parsed; each section has a preset, <=40
top-level settings, and balanced section-scoped style tags. Run `shopify theme check`
in your local theme and verify each section in the development Theme Editor before
publishing. No live theme was published or changed by this package.
