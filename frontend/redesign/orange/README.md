# Dinesh Palli — Personal Portfolio Experiment

Personal portfolio experiment on `feature/portfolio-ui-experiments`. The prior orange design is preserved on `feature/portfolio-orange-checkpoint` at `6afe054`. The main blue version at `frontend/redesign/` is unchanged.

## Current concept — Nav-only header + two-column studio spread (2 December 2026)

Following a Claude design review of the three-column layout, the header was simplified to a nav-only full-width grid and the studio spread was restructured from three columns to two broad columns grouping narrative content together.

### Layout

- **Header**: nav-only — no wordmark or location text. Four links (My work / Experience / My story / Contact) in a full-width CSS grid with equal zones, centred text and ≥44 px hit areas on all viewports. No hamburger menu.
- **Identity masthead**: full-width H1 (clamped 4–10 rem), thin rule, flex meta row (disciplines + location). Unchanged from previous version.
- **Studio spread** (5fr / 6fr grid at ≥1001 px):
  - *Left column*: personal introduction (row 1) + work index with top rule (row 2) — groups the narrative.
  - *Right column*: data sculpture spanning both rows, aligned to start. Canvas, SVG fallback and Noise/Structure/Signal controls unchanged.
  - Intro links display as a horizontal row with wrap.
- **Tablet** (601–1000 px): intro + art side by side (row 1), work index spanning full width below (row 2) as a 3-column grid.
- **Phone** (≤600 px): single column — intro → art → work, stacked. Art negative-gutter margins retained. Nav gutter narrowed to 12 px for 320 px fit.
- **Engineering feature / Journey / About / Education / Stack / Contact / Footer**: unchanged.

### Design review history

The initial Codex design review critiqued the original layout as a cosmetic reskin. The subsequent Claude design review of the three-column rebuild identified that the 3fr/5fr/3fr split placed the sculpture between introduction and work index, squeezing work titles and separating related narrative content. This revision consolidates intro + work into the left column and gives the sculpture full right-column height.

Previous Codex review: design direction and critique. Claude Opus 4.6: all implementation. No deployment performed.

### Previous baseline

Branch baseline `6afe054` preserves the original orange hero headed “From noise. To signal.”, dark engineering section and illustrated career timeline.

### QA status

Verified at measured CSS widths 320, 390, 768, 1024 and 1440 without horizontal overflow. Header contains only the four navigation links, with equal-width cells and evenly spaced centres. Phone hit areas measured 74×44 px at 320 px width; desktop links are 56 px high. All labels remain on one row and do not overlap. All four links reached the correct section anchors. Visual review covered the navigation strip, tablet composition and revised desktop grouping. Desktop introduction-to-work gaps measured 24–36 px. Temporary viewport and reduced-motion overrides were reset.

Source comparison against the pre-revision snapshot confirms main/footer content is unchanged, including all career and education details and images. Shared files, the blue version and particle JavaScript remain unchanged. No deployment performed.

## How it works

- `index.html` loads the shared parent stylesheet (`../styles.css?v=section-titles-1`), then `orange.css?v=studio-3`.
- `orange.css` supplies the studio spread layout, nav grid, cream/ink/orange palette, and responsive overrides.
- `creative.js` is an exact copy of the parent `creative.js` with one constant changed: `SECONDARY` from `#5A6A80` to `#F4F5EF` (cream). `INK` and `ORANGE_DIM` are unchanged.

## Palette

| Token | Hex | Usage |
|-------|-----|-------|
| Orange | `#FF5B35` | Art frame, contact bg, timeline rail/dots, journey links/flags |
| Ink | `#141715` | Journey bg, all headings, body text on cream, header rule |
| Cream | `#F4F5EF` | Body/header/work/about bg, headings on dark |
| Burnt orange | `#A83818` | Text links on cream (accessible contrast) |

## Preview

```
http://127.0.0.1:4173/redesign/orange/
```

Main blue version: `http://127.0.0.1:4173/redesign/`

## Dependencies

Requires the parent `../styles.css` — this directory has no standalone layout. No build step, no external requests.

## Work illustrations (v work-images-2)

17 small role-specific illustrations in the Journey timeline, one per career entry. See previous README versions for the full image manifest and responsive grid documentation. All images, grid areas and sizing are unchanged from the previous composition.
