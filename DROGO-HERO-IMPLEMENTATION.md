# Drogo Hero Banner — updated

This update upgrades the existing `sections/drogo-hero-banner.liquid` and its
`assets/drogo-hero.js` controller. It does not add a duplicate hero section
or alter the native Horizon slideshow.

## Install
1. Back up your development theme.
2. Extract this patch at the theme root, preserving the `sections/` and `assets/` paths.
3. In Shopify Theme Editor, add **Drogo Hero Banner** if it is not already on the page.
4. Choose desktop and mobile images per slide. The supplied mobile reference is best
   matched with the default 5:4 mobile aspect ratio and 28px mobile radius.
5. Configure the content, CTA, image focal points, controls, and colors in the section settings.

The section defaults are set to the reference content: “Diwali Sale”, “Festival Sale Offers”,
and “Shop Now”. The trust strip is disabled by default.

## Validation
The section schema JSON was parsed and setting references/IDs were checked. Dynamic
settings CSS is now in Shopify's Liquid-aware `{% style %}` block (not static
`{% stylesheet %}`). The two invalid range controls were corrected. The large section
settings count remains intentionally high for merchant customization; Theme Check may
show its advisory warning. Run Theme Check and preview the section before publishing. This package does not publish or change the live theme.
