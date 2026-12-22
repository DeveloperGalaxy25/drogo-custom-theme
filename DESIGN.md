# DESIGN.md --- Drogo Storefront Design System

## Purpose and authority

This defines Drogo's visual and interaction language. - Horizon 4.5.0
remains the functional/architectural foundation. - Drogo tokens and
approved design assets control brand appearance. - Inspect existing CSS
variables, token files, design-system documents, and reference assets
before choosing values. - Do not silently invent or replace established
tokens when the repository has a definitive value.

## Brand character

Modern, confident, clean, minimal, purposeful, product-focused, and
distinctive without decoration overload. Avoid clutter, excessive
gradients/shadows/borders/badges, random spacing, inconsistent radii,
unnecessary animation, and generic styling that conflicts with Drogo.

## Colors

Primary brand accent --- Tiger Flame: `#F25A2F` Core neutrals --- Black:
`#000000`; White: `#FFFFFF` Use repository tokens for additional
neutral, surface, text, border, and semantic colors. Do not introduce a
competing palette without approval. Use Tiger Flame intentionally for
primary actions, emphasis, and selected states. Maintain accessible
contrast and never communicate status by color alone.

## Typography

Use established project font tokens and font declarations. Forma DJR is
the referenced brand type direction; inspect actual local font assets
and configured stack rather than assuming files exist. Do not add remote
font dependencies without checking. Create a clear display, heading,
body, label, and utility hierarchy. Prefer fluid type (`clamp()` where
suitable), readable line-height and comfortable line lengths. Avoid
excessive weights, tracking, uppercase, and mobile clipping.

## Spacing and layout

Use existing spacing tokens and container/page-width conventions. Keep
rhythm consistent; use whitespace for hierarchy. Prefer `rem`, `%`,
`em`, `clamp()`, `min()`, `max()`, `minmax()`, Grid and Flexbox. Avoid
rigid dimensions. Use `px` only for hairlines or precise details. Keep
section padding and gaps consistent across homepage, collection, PDP,
cart, and support pages.

## Responsive behavior

Mobile-first, then adapt upward. Preserve hierarchy, stack columns
cleanly, maintain image ratios, prevent horizontal overflow, keep
navigation and purchase controls usable, and test small/large phones,
tablet, laptop, and wide desktop. Do not hide essential product or
purchase information on mobile.

## Components

Keep a coherent visual system across announcement bar, header,
navigation/mega menu, buttons, icon buttons, forms, product/collection
cards, product gallery/details, price/availability/variants,
merchandising widgets, carousel, tabs, accordion, drawers/dialogs,
footer, and support content. Prefer reusable components. Keep controls
recognizable and states consistent. Preserve Shopify-native behavior and
avoid competing with Horizon or app UI.

## Product and merchandising hierarchy

PDP priority: 1. Product media 2. Product title and essential details 3.
Price and availability 4. Variant selection 5. Primary purchase action
6. Supporting/trust details 7. Cross-sells, recommendations, comparison
Merchandising should complement rather than compete with the purchase
decision. Use consistent cards, clear headings and spacing, restrained
accents, genuine product/review/popularity data, and never overlap core
controls.

## Images and media

Use Shopify responsive image delivery. Preserve quality and intentional
crop; support merchant focal position where applicable. Reserve aspect
ratio to prevent layout shift. Do not stretch. Informative images need
meaningful alt text; decorative images use empty alt. Lazy-load
below-fold media and prioritize only the actual LCP asset.

## Motion and states

Motion should be subtle, purposeful, and quick. Respect
`prefers-reduced-motion`; avoid layout-shifting animation and
distracting autoplay. Provide visible hover, active, focus, disabled,
loading, and error states. All menus, drawers, dialogs, and carousels
must be keyboard usable.

## Theme Editor

Use design-system defaults and provide useful merchant customization for
content, links, layout, responsive columns, image ratio, spacing,
approved color schemes, source/product count, card options, and
carousel/grid behavior. Prefer controlled token-based choices; avoid
settings that undermine brand consistency or do not work.

## Accessibility and usability

Target WCAG 2.2 AA. Use semantic HTML, logical heading order, sufficient
contrast, visible focus, accessible control names, practical touch
targets, readable type, and clear status/error messaging. Use live text
instead of text embedded in images whenever possible.

## CSS conventions

Reuse existing Drogo variables and token files. Scope component styles;
use clear Drogo naming. Avoid broad selectors, duplicated tokens,
unnecessary libraries, and `!important` unless justified. Keep CSS
responsive and maintainable.

## Visual QA

Check spacing, alignment, hierarchy, contrast, responsive behavior,
clipping, overlap, overflow, sticky/z-index conflicts, modal collisions,
layout shift, variable product content, and mobile usability. Confirm
the result matches current Drogo references and tokens.

## Design decision order

1.  Inspect existing Drogo tokens/components.
2.  Follow approved design references and current implementation.
3.  Choose the simplest consistent solution.
4.  Preserve Shopify/Horizon functionality.
5.  Ask before introducing a materially new visual direction when
    requirements are ambiguous.
