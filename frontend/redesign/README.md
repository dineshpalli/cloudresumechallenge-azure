# Signal / Noise — Portfolio Redesign (Editorial)

Local prototype of a personal portfolio for Dinesh Palli (Data Engineer).
Buildless static site: HTML, CSS, and vanilla canvas 2D — no dependencies.

## Design

Light editorial portfolio on a cool white surface (#F5F6F8). Deep ink typography (#161B24) with cobalt blue (#2548E8) accent. System sans-serif for all type, with one Georgia italic accent on 'signal.' in the hero headline. No images are referenced or loaded — the interactive particle sculpture is the sole visual signature. No postcards, no generated illustrations, no external assets.

## Files

```
frontend/redesign/
├── index.html      Hero, current work, 17-entry journey timeline, about/education/stack, contact
├── styles.css      Editorial layout, cobalt accent, light surface, asymmetric composition
├── creative.js     Interactive 3D particle sculpture on <canvas>
├── assets/         Old postcard files remain on disk but are not loaded
└── README.md
```

## Content structure

- **Hero** — oversized headline 'From noise. To signal.' with cobalt italic accent; particle sculpture right; compact Noise/Structure/Signal segmented control (no pause button, no state caption); slim header with Work/Journey/About/Contact nav; current-role context line at bottom
- **Current work** (#work) — NPG platform: editorial split heading, simplified Airbyte → Airflow → BigQuery → dbt → BI flow diagram (5 tools in one horizontal row, pure HTML/CSS), three-column metric band (6 brands / 21 sources / 49+ models), expandable engineering details with bullet list
- **Journey** (#journey) — all 17 roles as native `<details class="career-entry">` within `<ol class="timeline">`, descending start date, cobalt rail/dots, four-column desktop summary (date, org, role, location), location always visible before click as rightmost column; expand for full CV bullet lists (`<ul class="role-bullets">`); overlap flags preserved; entries start closed
- **About** (#about) — asymmetric editorial statement + narrative prose; 3 education degrees as native `<details class="education-entry">` with plus/minus affordance, expanding to reveal full CV bullet lists including grades, scholarships, rankings, tutoring and extracurriculars; stack and languages as compact ruled lists; personal section with latte art and interests; Cloud Resume Challenge link
- **Contact** (#contact) — cobalt section, large heading, visible email/LinkedIn/GitHub links
- **Footer** — city, local design preview note, back to top

## Interaction

The particle sculpture (creative.js) renders Noise/Structure/Signal shapes via three segmented-control buttons with `aria-pressed`. Pause/resume toggle and state caption have been removed. Shape selection works in reduced-motion mode (static snap). Pointer interaction, document-visibility and offscreen pausing are preserved. JS adds `js-art-ready` class to `.hero`.

## Content sources

- Role facts restored from user-supplied CV and LinkedIn experience text (Nov 2026), with full bullet lists per role
- Curated metrics: 6 brands / 21 sources / 49+ models (NPG), 37.48% (Olympus), 26% cluster purity (thesis), 29.6% AP0.5 (SelfAdapt team)
- Education CV bullets restored: grades, scholarships, class rank, tutoring, badminton
- SelfAdapt paper: https://arxiv.org/abs/2508.11411
- Thesis code: https://github.com/dineshpalli/masterthesis
- Squidpy: https://github.com/scverse/squidpy
- Cloud Resume Challenge: https://github.com/dineshpalli/cloudresumechallenge-azure

All 17 roles, 3 degrees, overlap notes and reconciliation choices from `docs/portfolio-content-sources.md` are preserved.

## Content gaps

- No CV download file, personal photo, or latte art photos
- German language support deferred

## Preview

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory frontend/redesign
```
Visit http://127.0.0.1:4173/

No build step. No external requests.

## Status

Local prototype — no deployment or hosting decision made.
Asset query versions updated to `?v=type-art-3` for cache busting.
Timeline and content sourced from confirmed CV and LinkedIn data, Nov 2026.

### Orange variant — work-images-2

**Thumbnail derivatives.** All 17 work-illustration `<img>` elements now reference 320 px `-thumb.png` derivatives (e.g. `01-npg-thumb.png`) instead of the full 512 px sources. Original 1 254 px PNGs are preserved on disk. Intrinsic `width`/`height` attributes updated from 512 to 320 to match. The `prompts.json` asset manifest includes `thumbnail_filename` fields for each entry. Total thumbnail payload ~3 012 KiB vs ~49 MiB for full sources.

**Grid-area layout fix.** Replaced explicit `grid-column`/`grid-row`/`order` placement on summary children with named `grid-template-areas` across all three breakpoints (desktop, tablet 601–1000 px, mobile ≤ 600 px). This fixes the mobile bug where `grid-row: 1 / -1` on `.work-thumb` forced the date row to 64 px tall, leaving a ~45 px gap between date and organisation. Thumbnail now uses `align-self: start` (desktop) for consistent top-alignment.

**QA status:** to be verified — browser QA at 320, 390, 768, 1 440 and 1 920 px widths has not yet been performed for this revision. Previous revision's QA notes remain in `../../docs/portfolio-redesign-qa.md`.
