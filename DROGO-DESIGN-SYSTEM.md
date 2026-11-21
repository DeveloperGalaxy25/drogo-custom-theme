# Drogo Design System — implementation notes

The first foundation pass is in `assets/drogo-design-system.css`. It centralizes the brand palette, semantic aliases, typography roles, proposed responsive type sizes, spacing, layout, shape and interaction tokens.

## Typography asset dependency
The approved brand family is Forma DJR (Regular for body copy, Medium for headlines). The ZIP did not include licensed Forma DJR webfont files. Until the brand-approved `.woff2` files and web-use license are supplied, the CSS uses a system fallback stack. Do not source or redistribute font files without authorization. Once supplied, add `@font-face` declarations in `drogo-design-system.css` and verify actual weight mappings.

## Source labels
- Brand colors and typeface roles: brand-approved.
- Warm orange ramp: values supplied in the Drogo Figma exploration.
- Responsive sizes, spacing, gutters, radii and control dimensions: proposed implementation defaults; validate against finalized desktop/mobile Figma frames.

## Integration
`layout/theme.liquid` loads the design-system stylesheet after Horizon's generated typography and palette variables so the compatibility bridge can override them without editing Horizon's core CSS. Existing theme sections, snippets, settings schema and JavaScript are otherwise untouched.
