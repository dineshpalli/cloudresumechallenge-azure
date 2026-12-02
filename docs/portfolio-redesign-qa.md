# Signal / Noise — local prototype checks

Latest verification: 30 November 2026. Source implementation: Claude Opus 4.6. Design direction and verification: Codex.

## Fluid typography, centered rail and clearer artwork — 30 November

- Applied Dinesh's exact introduction and casual hobby wording. Latte art is now a brief aside alongside reading, Stoicism, badminton, working out and creative writing. Career and education content is unchanged.
- Removed the narrow role/education/body caps and fixed section maxima. Expanded role text now uses its full available row: measured **256, 326, 681, 1314 and 1790px** at viewport widths **320, 390, 768, 1440 and 1920px** respectively, matching the role row width. Body paragraphs and bullets are justified with natural final lines; headings and summary labels retain their normal alignment.
- Timeline dots use the rail border midpoint and a shared gap variable. Measured maximum center discrepancy was under **0.18 CSS pixels** across those widths, within subpixel rendering rounding.
- Browser layout checks at those five widths reported matching document/viewport widths and no inspected overflowing main/header/footer elements, including an expanded current role and degree. All three art-state controls worked with reduced motion emulated.
- The sculpture uses its available column width, responsive framing, larger point radii and visible slate secondary points. Its three geometry functions remain unchanged. Mobile framing was tuned for the smaller mobile geometry; a final projected-bounds fit prevents the Signal surface from reaching the canvas edge. Final review results follow below.
- Final `type-art-3` review confirmed all three states on a fresh 390px page load with reduced motion, including the complete Signal shape with an edge margin. Restored default viewport and normal motion, reloaded and confirmed the three controls again. No runtime console errors were reported; `node --check creative.js` passed. Seventeen roles/visible locations and three degrees remain present. No viewport or media overrides remain active.
- Source comparison confirmed every career/education disclosure and all three state geometry functions are unchanged. No commit, push, deployment, physical-device check or automated accessibility audit was performed.

## Flow sequence and visible location column — 30 November

- Claude Opus moved Airflow directly after Airbyte in the same five-stage row: **Airbyte → Airflow → BigQuery → dbt → BI**. The separate orchestration box and its CSS were removed. The row remained aligned at measured 601, 768, 1024 and 1440 CSS pixels; phone layouts retain the same order vertically.
- All **17 role summaries** now contain an always-visible location. Wide layouts use date/employer/role/location columns; tablet and phone layouts wrap the location beneath the role. Confirmed four-column placement at 1440 pixels and all seventeen locations visible with all career entries closed.
- User corrections verified: LMU roles show **Munich, Germany**, Charité and Helmholtz Imaging **Remote / Berlin**, Chegg **Remote / India**, Impakter **Rome, Italy**. No location remains duplicated inside expanded bodies. Charité expansion retained its four bullets and the visible location.
- Browser checks passed at measured CSS widths **320, 390, 601, 768, 1024 and 1440**: matching document/viewport widths, no inspected overflowing page elements, no orphaned flow connectors in the checked horizontal layouts, and no reported runtime console errors. Temporary viewport and reduced-motion overrides were reset; the current preview is open at Journey.
- Static comparison confirmed all role/education bullet lists and `creative.js` are unchanged. Cache version is `locations-1`. No deployment or commit was performed.

## Controls, spacing and CV bullets — 30 November

- Implemented all seven requested refinements with Claude Opus. Removed the pause control and state caption from HTML/CSS/JS, reduced the three state buttons to **32px** high, and included Airflow as an orchestration band above the existing ingestion-to-BI flow. Sculpture geometry and reduced-motion/offscreen/visibility protections remain in place.
- Removed “not a promotion”. All **17 career entries** now have disc bullet lists containing the supplied CV/LinkedIn achievements. Education has **3 native expandable entries**, with plus/minus indicators and **5, 1 and 2 bullets** respectively. Grade, rank, scholarship, event, tutoring and badminton details were restored. Education expansion worked by mouse and keyboard.
- In the final `refinements-2` preview, expanded every career and education entry and checked measured CSS widths **320, 390, 768 and 1440**. Document width matched viewport width; no inspected main/header/footer elements overflowed. Bullet list markers were confirmed as `disc`.
- Measured final gaps: **56px** between Engineering details and the Journey label, **57px** between the last timeline row and About. All career/education entries were closed again after verification.
- Noise, Structure and Signal updated correctly both with reduced motion emulated and with normal motion restored. No pause control or state caption was present. Final preview reported no runtime console errors; `node --check creative.js` passed. Temporary viewport and media overrides were reset.
- The current local preview remains open. No commit, push, deployment, automated accessibility audit or physical-device/browser matrix was performed.

## Editorial reset — 30 November

Dinesh asked to retain the particle circle / Structure / Signal interaction and redesign the rest, then explicitly remove the postcards. The active page now uses no raster images. Earlier verification sections below describe superseded layouts.

- Claude Opus rebuilt the HTML/CSS around a cool light surface, cobalt accents and expressive sans/italic typography. Current NPG work precedes a compact native-disclosure career timeline; education, stack, languages and personal interests are consolidated into the second half.
- Source integrity checks confirmed seventeen separate career entries/disclosures, zero image elements or postcard references, one h1, unique IDs, valid anchor targets, retained external research/project/contact links and an unchanged `creative.js` file compared with the pre-reset copy.
- The first browser pass measured **320, 390, 768 and 1440 CSS pixels**, with matching document widths and no inspected main/header/footer elements overflowing. Noise, Structure and Signal selections updated correctly. The coffee career disclosure expanded.
- With script execution disabled during page load, the static SVG fallback remained visible and inactive sculpture controls were hidden. After re-enabling browser inspection without reloading the document, the last historical career disclosure expanded natively. All seventeen roles remained present. JavaScript execution was restored afterward.
- Final `editorial-3` follow-up rechecked at measured **320, 390, 768 and 1440 CSS pixels**: matching document widths and zero inspected overflowing main/header/footer elements. The browser confirmed seventeen career entries, zero images, 16px role text and the updated label color. Charité's native disclosure and current-work engineering details both opened correctly.
- Pause changed the motion control to Resume motion; Signal selection worked while paused. Noise and normal motion were restored for the preview. The unchanged sculpture script passed `node --check`. No browser runtime errors were reported. Temporary viewport, reduced-motion and script-execution overrides were restored.
- Readability polish raised regular body/role text and labels, improved footer contrast, removed the intro opacity animation, closed career entries initially and restored the retired Azure project description. Secondary text is now `#616978`; primary cobalt links on the light surface have approximately 6.12:1 contrast, white on cobalt 6.62:1 and footer text on ink 9.52:1. This is a palette check, not a full accessibility audit.
- The current design is open in the existing local preview tab. It remains a local draft; no commit, push, deployment, automated accessibility audit, physical-device check or browser matrix was performed.

## Digital postcard revision — 30 November

- Replaced the four earlier illustration themes with **eight generated digital postcards**, used in all **18 image placements** across the seventeen-role timeline and personal coffee section. Original prompts and filenames are recorded in `frontend/redesign/assets/postcard-prompts.json`. Earlier assets remain unused on disk.
- Visually reviewed all eight cards. Paper textures, halftone collages, decorative stamps and location lettering match the requested style. Captions identify them as illustrations; coffee imagery is not represented as Dinesh's own photographed latte art.
- Verified the served `postcards-1` stylesheet uses `object-fit: contain` and 3:2 framing. Mobile removes the slight card rotation. Cards are shown uncropped.
- Browser checks passed at measured CSS widths **320, 390, 768 and 1440**, with document width matching viewport width and no inspected timeline/image overflow. All eighteen images loaded successfully. No runtime console errors were reported.
- Static checks passed: seventeen roles, eighteen image elements, eight distinct existing postcard files, descriptive alt text, one h1, unique IDs and valid anchor targets. `node --check frontend/redesign/creative.js` passed. Career facts and interaction code were unchanged in this imagery revision; prior disclosure and no-JavaScript results below remain applicable.
- Temporary viewport and reduced-motion emulation overrides were reset after review. The local draft remains unpublished.

## CV and timeline revision — 30 November

- Replaced the project-led Selected work chapter with all **17 separate roles**, ordered by start date from the current CV and supplied LinkedIn history. Research and teaching overlaps are retained. Three education entries, current stack, languages, interests and business email were added.
- Current role is now confirmed by Dinesh's supplied CV. Source reconciliation is documented in `portfolio-content-sources.md`. No phone, postcode or precise residential location was copied into the redesigned page.
- Every role has an image; the personal coffee section has another. All **18 image elements loaded successfully** in the browser, reusing four original role-themed assets. These are explicitly labelled illustrations, not workplace or personal latte-art photographs. Built-in imagegen prompts and filenames are in `frontend/redesign/assets/image-prompts.json`.
- Final browser layout passed at measured CSS widths **320, 390, 768 and 1440** with document scroll width matching viewport width and no inspected content overflowing. The five-link mobile navigation wrapping was corrected after the 320-pixel check.
- Native NPG technical-details disclosure opened correctly. With JavaScript disabled, additional teaching/freelance roles, the last historical role, education, coffee story and static hero fallback remained present; inactive art controls were hidden.
- Static checks passed for **17 chronological roles, 18 images, 3 degrees**, one h1, unique IDs, valid anchor targets, local asset files and the intended email contact. `node --check creative.js` passed; the hero script itself was not changed for this revision.
- Final preview reported no runtime console errors. Asset references use `cv-timeline-2` to avoid the earlier in-app stylesheet cache issue.

The site remains a local design draft. Actual workplace/personal photos, a downloadable résumé file and a German version remain optional follow-up work. No deployment, cross-browser matrix, physical-device test or automated accessibility audit was performed.

## Earlier prototype verification — 29 November

## Result

The creative prototype in `frontend/redesign/` is ready for design review. It uses an orange, ink and cream visual system, distinct project illustrations and an interactive particle sculpture. It is a static site with no Azure runtime dependency. The original site and deployment workflows were not changed.

## Verified

- Browser layout at measured CSS widths **320, 390, 768 and 1440**: document scroll width matched viewport width, inspected page elements remained within the viewport, and artwork controls stayed below the canvas. No document overflow clipping is used.
- Final body-text and caption polish rechecked at 390 pixels; the loaded stylesheet included the current cache version, captions used ink text, and project body text measured 16 pixels.
- Noise, Structure and Signal controls changed the selected state and artwork. Pause/resume worked; changing to Signal while paused produced the selected form immediately.
- Keyboard Tab exposed the skip link; Enter moved focus to `main`.
- With JavaScript disabled in the browser, the original SVG fallback and work, About and contact content remained present; inactive art controls were hidden.
- With reduced motion emulated, the browser reported the preference, hid the motion toggle, used instant anchor scrolling, and allowed Signal selection. Source review confirmed the animation-loop guard includes reduced motion, pause, page visibility and offscreen state.
- No runtime console errors were observed in the final preview.
- `node --check frontend/redesign/creative.js` passed.
- Static HTML checks passed: one h1, unique IDs, valid local anchor targets, referenced local assets present, cache versions applied and no trailing whitespace in active source files.
- Active HTML/CSS/JS contain no request to the retired Azure API and no fetch calls. The legacy `main.js` in this prototype directory is not loaded.
- The served stylesheet matched the saved file over HTTP. The in-app browser retained an older stylesheet during review; versioned asset references resolved that mismatch. Increment the version or fingerprint assets when preparing subsequent revisions.

## Limits and remaining content

This is a local prototype, not a deployed portfolio. No Lighthouse run, automated accessibility audit, full contrast audit, physical touch-device test or browser matrix was performed. Basic palette contrast was calculated; ink on orange is approximately 5.85:1.

The first prototype used provisional public-profile biography. This was superseded by Dinesh's current CV and LinkedIn text on 30 November. A current photo, résumé download and any German version remain pending. Cloud Resume Challenge is explicitly historical; SelfAdapt is described as a research collaboration.

See `frontend/redesign/README.md` for commands to serve the prototype locally.
