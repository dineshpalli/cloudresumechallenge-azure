# Orange Palette Preview

Color-only snapshot of the current portfolio layout. The main blue version at `frontend/redesign/` is completely unchanged.

## How it works

- `index.html` mirrors the current redesign markup exactly. It loads the shared parent stylesheet (`../styles.css?v=section-titles-1`) for all layout, typography and spacing, then `orange.css?v=orange-2` to override colors only.
- `orange.css` contains no dimension, padding, font, layout, transform, visibility or animation changes — only `color`, `background`, `border-color`, `outline-color` and `text-decoration-color` overrides.
- `creative.js` is an exact copy of the parent `creative.js` with one constant changed: `SECONDARY` from `#5A6A80` to `#F4F5EF` (cream). `INK` and `ORANGE_DIM` are unchanged.

## Palette

| Token | Hex | Usage |
|-------|-----|-------|
| Orange | `#FF5B35` | Hero bg, contact bg, timeline rail/dots, dark-section links/flags |
| Ink | `#141715` | Work/journey bg, all headings, body text on light surfaces |
| Cream | `#F4F5EF` | Body/about bg, headings on dark, selected button text |
| Burnt orange | `#A83818` | Normal text links on cream (accessible contrast) |

## Preview

```
http://127.0.0.1:4173/redesign/orange/
```

Main blue version: `http://127.0.0.1:4173/redesign/`

## Dependencies

Requires the parent `../styles.css` — this directory has no standalone layout. No build step, no external requests.

## Verification

Source comparison confirmed identical body markup/content, color-only CSS properties and a renderer differing only in its secondary particle color. Hashes confirmed the four parent blue files are unchanged. Browser checks passed at measured CSS widths 320, 390 and 1440 without inspected overflow. All three art controls, a career disclosure and an education disclosure worked; 17 visible locations and 18px section titles were retained. Section colors and dark/light bullet readability were verified. No runtime console errors were reported. Viewport and reduced-motion overrides were reset. No deployment was performed.
