# Orange Palette Preview

Orange portfolio preview with role-specific illustrations. The main blue version at `frontend/redesign/` is unchanged.

## How it works

- `index.html` retains the current redesign content and adds 17 career thumbnails. It loads the shared parent stylesheet (`../styles.css?v=section-titles-1`), then `orange.css?v=work-images-2`.
- `orange.css` supplies the orange palette and responsive summary grids for the work illustrations.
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

## Work illustrations (v work-images-2)

17 small role-specific illustrations added to the Journey timeline, one per career entry. Each image sits on the far right of the collapsed `<summary>` row as a `.work-thumb` element.

- **Style**: flat modernist geometric editorial art — cut-paper arcs, angular silhouettes, ivory paper grain, distressed screen-print ink, thin circular construction lines, restrained warm accents. Original subjects drawn from each work role.
- **Placement**: inside `<summary>`, after `.tl-location`, before `.tl-flag` where present. Not inside the expanded `.tl-body`. No images on education, hero, personal or current-work sections.
- **Sizing**: `width`/`height` attributes 320×320; CSS renders 88×88 px desktop, 80 px tablet, 64 px phone. `object-fit: contain`, `aspect-ratio: 1`, 3 px border-radius, ivory background, fine border.
- **Grid**: desktop adds a 5th column (88 px) for the thumbnail; tablet uses 3-column grid with 80 px thumb column; mobile uses 2-column (1fr + 64 px) with the thumb spanning all rows on the right.
- **Performance**: `loading="lazy"`, `decoding="async"` on all images. The page loads 320×320 `-thumb.png` derivatives, approximately 3 MB combined; full-resolution generated originals are preserved alongside them.
- **Asset manifest**: `assets/work-illustrations/prompts.json` documents the generation prompts.

### Image files (in career-entry order)

| # | File | Subject |
|---|------|---------|
| 0 | `01-npg.png` | Geometric newspaper press and data ribbons |
| 1 | `02-seedalive.png` | Seed pod, leaves and route arc |
| 2 | `03-coffee.png` | Geometric cappuccino cup and milk stream |
| 3 | `04-olympus.png` | Healthcare ledgers and analytic bars |
| 4 | `05-helmholtz-munich.png` | Geometric cell clusters |
| 5 | `06-helmholtz-imaging.png` | Imaging lens and cell contours |
| 6 | `07-hpi.png` | Open book and image frames |
| 7 | `08-helmholtz-thesis.png` | Cell shapes flowing to constellations |
| 8 | `09-charite.png` | Geometric inspection lens and cell segmentation |
| 9 | `10-icb.png` | RNA-like ribbon and notebook |
| 10 | `11-lmu-immunity.png` | Leaf shield |
| 11 | `12-lmu-genomics.png` | Geometric bee and DNA ribbon |
| 12 | `13-scverse.png` | Stylised squid and data tiles |
| 13 | `14-lmu-biotech.png` | Strawberry and fruit fly |
| 14 | `15-chegg.png` | Lamp-lit field guide and botanical specimen |
| 15 | `16-impakter.png` | Newspaper folding into a paper plane |
| 16 | `17-kvk.png` | Agricultural rows, wheat and abacus counters |

### Responsive behaviour

- **Desktop (>1000 px)**: 5-column summary grid — date / org / role / location / thumb. Flag row spans columns 2–4; thumb spans all rows.
- **Tablet (601–1000 px)**: 3-column grid — date+org top, role/location/flag stacked below, 80 px thumb far right spanning rows.
- **Mobile (≤600 px)**: 2-column grid — all text stacks in column 1, 64 px thumb in column 2 spanning rows. No images hidden on phone.

### Checkpoint

Pre-work-images checkpoint: `http://127.0.0.1:4173/redesign/checkpoints/2026-12-01-orange-before-work-images/orange/`

### QA status

Verified all 17 distinct thumbnail assets loaded at 320×320 and remain visible in collapsed career summaries. Responsive checks at measured CSS widths 320, 390, 768, 1024 and 1440 found no horizontal overflow; images sit flush with the right edge of each summary. Phone text rows have a compact 2 px gap. Visual checks covered the small-screen timeline and an expanded role with all six bullets. Temporary viewport and reduced-motion overrides were reset.

Checkpoint SHA-256 checks passed. Shared parent CSS and the orange animation are unchanged. Comparing body markup after removing the 17 added image elements confirmed the existing content and structure were preserved. No deployment was performed.

## Prior verification

Source comparison confirmed identical body markup/content, color-only CSS properties and a renderer differing only in its secondary particle color. Hashes confirmed the four parent blue files are unchanged. Browser checks passed at measured CSS widths 320, 390 and 1440 without inspected overflow. All three art controls, a career disclosure and an education disclosure worked; 17 visible locations and 18px section titles were retained. Section colors and dark/light bullet readability were verified. No runtime console errors were reported. Viewport and reduced-motion overrides were reset. No deployment was performed.
