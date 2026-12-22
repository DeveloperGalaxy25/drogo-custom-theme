# Drogo header / mega-menu initial implementation

The new header is isolated in `sections/drogo-custom-header.liquid`, with styling and interaction logic in `assets/drogo-custom-header.css` and `assets/drogo-custom-header.js`. The previous Horizon header section/snippets remain in the theme for recovery.

## Theme Editor setup

Open **Customize → Header group → Drogo custom header**.

1. Edit the seven initial Navigation / mega menu blocks. Select the Shopify menu for each label and choose a desktop layout:
   - Category image grid (All Categories)
   - Promo cards (Combos)
   - Product grid (Bestsellers / New Launches)
   - Offers cards (Offers)
   - Shop by chair tiles (Shop By Chair)
   - Link columns + quick links (More)
2. Add **Category tile** blocks. Set `Show under menu label` to the exact navigation label, upload its image, title and link. The `Show in mobile category grid` toggle controls inclusion in the mobile category tiles.
3. Add **Promo / product card** blocks. Match the `Show under menu label` to a nav label. Upload a banner/image and add title, optional subtitle and link. For Product grid layouts, select a Shopify product.
4. Add **Mobile featured link** blocks for the Bestsellers / New Launches cards in the mobile drawer.
5. Add **Mobile quick link** blocks. Choose Quick Access or More From Drogo, then set icon/title/link.

The mobile drawer includes search, category tiles, promo/combos cards, featured links, Quick Access, More From Drogo, and an optional expandable copy of the configured Shopify navigation menus.

## Interactions

- Desktop mega menus open on hover or click and close on outside click / Escape.
- Mobile navigation opens as a left-side drawer with backdrop; tap backdrop or close icon, or press Escape, to dismiss. Focus is moved into the drawer and restored on close.
- Search submits to Shopify's search route.
- The cart trigger uses Horizon's native `#cart-drawer/toggle` event and existing cart drawer. It follows the store's `cart_type` setting; when cart drawer is disabled it links to the cart page.
- Announcement bar is retained and ordered before the custom header in `sections/header-group.json`.

This is the first functional/layout pass based on the provided screenshots. The image assets and destination URLs should be selected in the Theme Editor; the screenshots themselves are not automatically converted into individual Shopify media assets.
