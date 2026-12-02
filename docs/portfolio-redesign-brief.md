# Dinesh Palli — portfolio redesign

Prepared 28 November 2026; updated 30 November 2026. The local prototype lives in `frontend/redesign/`. Dinesh requested Claude Opus for all subsequent coding. The current direction retains the **Noise / Structure / Signal** particle interaction within a substantially rebuilt editorial portfolio. Codex handles design direction and browser review; Opus implements the source. Biography and dates use Dinesh's supplied current CV and LinkedIn history; the visual design remains a draft for review.

## Editorial reset — current brief

Dinesh rejected the overall postcard design and explicitly asked to preserve the dot-circle interaction while changing the rest. Remove all postcard imagery and image captions from the active page. Leave earlier generated assets on disk as unused history.

Use a cool light background, deep ink, cobalt accents and expressive sans/italic typography. The sculpture remains the signature visual, with its existing behavior and accessibility support preserved. Lead with the current GCP engineering work, followed by a compact, expandable timeline of all seventeen roles. Keep the three degrees, stack, languages, research and project links, and text-led personal latte-art detail. Consolidate repeated content and avoid tall repeated image/text blocks. Present the current NPG contribution as current work, not a newly curated Selected work section.

Core content remains static and readable without JavaScript, with native details for the career entries. No new raster assets, external dependencies, private employer sources, deployment or Azure changes are required. The older directions below describe prior iterations and do not override this reset.

### Requested refinements

Dinesh subsequently asked for smaller Noise / Structure / Signal buttons, removal of the pause option and state caption, Airflow in the platform illustration, and substantially less empty space before and after Journey. Preserve the sculpture forms and reduced-motion support. Restore substantive CV/LinkedIn achievements as bullet lists inside all career disclosures, remove “not a promotion”, and give all three degrees native plus/minus disclosures containing the supplied education bullets. These requests supersede the earlier condensed education presentation and short career paragraphs.

Further typography/art refinements: center timeline dots precisely on the rail, make body text use available screen width with justified longer text, and remove arbitrary narrow paragraph/body caps. Keep latte art as a casual hobby alongside the other interests. The hero introduction should use Dinesh's exact replacement copy beginning “Turning raw sources into KPIs people trust.” Make the existing particle sculpture slightly larger and clearer with responsive framing; preserve its three shapes and interaction.

## Earlier direction: Signal / Noise with illustrated timeline — superseded

Replace the first version's résumé-like composition with an expressive creative portfolio: a vivid orange chapter, oversized editorial typography, distinct project artwork, and an interactive three-dimensional particle sculpture. Visitors can morph the illustrative sculpture between Noise, Structure, and Signal. Pointer interaction adds a tactile quality; pause and reduced-motion support keep the experience accessible. Static HTML and an original SVG fallback preserve the content without JavaScript.

The main work chapter is now **The path so far**, a reverse chronological timeline of all seventeen roles from Dinesh's newly supplied CV and LinkedIn history. It includes teaching, open-source work, lab rotations, freelance subject work, business development, coffee, marketing and agriculture alongside data engineering and research. Overlapping appointments remain separate. SelfAdapt is linked from the Charité role; Cloud Resume Challenge remains a compact personal-project strip. The old Selected work chapter and duplicate short career list have been replaced. Current engineering work, skills, education, languages and public email now come from the supplied CV; see `portfolio-content-sources.md` for reconciliation choices.

Dinesh confirmed latte art as a personal skill. It appears in the Copenhagen Coffee Lab career entry and a personal section after the About narrative. Do not invent where he first learned it or substitute generated latte art for his own portfolio photographs. Following his request for digital postcards, eight original landscape collages now illustrate the career chapters: data, business, Hamburg coffee, Berlin research, Munich research, teaching, Rome and India. Paper grain, halftone imagery, stamps and location lettering form a coherent visual system. All cards remain fully visible rather than cropped; related roles share a postcard. These are explicitly disclosed as illustrations. Their built-in imagegen prompts are recorded in `assets/postcard-prompts.json`. The four earlier illustrations remain on disk but are unused. Real workplace and latte-art photographs can be added when supplied.

Treat the original Data in Motion proposal below as historical rationale, not the current visual specification. The former purchase-stage demo was replaced by the sculpture interaction. Keep the prototype independent of Azure and review locally before deployment decisions.

## Purpose

Replace the old online résumé with a personal portfolio centred on data engineering. Give visitors a quick understanding of Dinesh's work, evidence through a few substantial projects, and a clear way to connect. Retain the computational biology and machine learning background as a distinctive part of the story.

The previous Azure-hosted site is retired because of cost. The new portfolio should render as static files, without a database, function app, visitor counter, or cloud account needed to view it. Choose the production host after the first design and current content are settled; check its current terms and custom-domain support then.

## What the references suggest

These are design interpretations of the supplied references, not a claim that every effect should be used.

- [OriginKit](https://www.originkit.dev/): tactile objects, expressive type, material treatments, and interactive visual experiments. Create original assets and interactions rather than copying components wholesale.
- [Julia's website inspiration reel](https://www.instagram.com/reel/De9okzNoMJ-/): memorable composition and playful details. The public reel showed a studio portfolio with a physical collage treatment.
- [Premium interactions, Part IV](https://www.instagram.com/p/DgNTvDZCMNX/): deliberate changes of page rhythm, tactile imagery, and a designed ending. The caption also discusses performance and mobile tradeoffs.
- [Premium interactions, Part III](https://www.instagram.com/p/DfcHEYJiJP_/): restrained decode-in text and a scroll-synced project index could suit data engineering. A driving game or compulsory 3D journey would obscure the project evidence.
- [MotionSites demonstration](https://www.instagram.com/reel/DfaSWitvz_g/): a coherent visual brief plus visual review is useful. The reel's claims about its skill were not independently tested; no skill has been installed.
- [Julia's portfolio reel](https://www.instagram.com/reel/Dd08uX3ocwk/): personality and a recognisable visual identity matter alongside technical competence.

Public captions and available previews were inspected. This is not a frame-by-frame audit of all reels or every carousel slide.

## Proposed direction: Data in Motion

An editorial portfolio organised around the journey from raw data to something useful. One original, interactive pipeline is the signature visual. Typography and project storytelling carry the rest of the experience.

### Visual language

- Graphite `#171918`, off-white `#F5F6F2`, and orange `#F06432`. Use dark text on orange buttons; verify actual contrast in implementation.
- Oversized, tightly composed sans-serif headlines; restrained monospace for technical annotations. Use local/system fallbacks, with no runtime font requirement.
- A generous, asymmetric desktop composition with thin rules, broad project panels, and deliberate light/dark chapter changes.
- An original pipeline drawn with SVG/CSS: small raw records converge into a model and become a clean output. This is an explanatory visual, not a simulated production console.
- A real portrait in the personal section once Dinesh chooses an up-to-date photo. The existing 2023 image is an available asset, not evidence of current appearance.

Alternative directions if this tone misses: **Engineering Field Notes**, a quieter light editorial site with annotated diagrams; or **Systems Playground**, a more experimental dark canvas with interactive technical objects. Data in Motion offers the strongest starting balance between personality and accessible project evidence.

### Page sequence

1. **Introduction.** Dinesh Palli, Data Engineer. Proposed headline: “Making data make sense.” Short supporting copy, “Explore my work” and “Get in touch” links. Place the pipeline illustration alongside the headline. Avoid unconfirmed availability or performance statistics.
2. **Selected work.** Two or three substantial stories. Each states the problem, Dinesh's contribution, the approach and tradeoff, and a supported outcome. Use project-specific visuals, rather than a grid of identical technology cards. A sticky desktop index highlights the project in view; mobile uses an ordinary vertical sequence.
3. **How I work.** Let visitors inspect “Ingest”, “Model”, and “Deliver” stages of one small, explicitly labelled illustrative dataset. Selecting a stage changes its explanation and sample output. Native buttons, keyboard support, and a readable static fallback are required.
4. **The path here.** A concise career narrative connecting biological research, applied ML, BI, and data engineering. Highlight the publication with the actual paper link. Add a small personal detail that Dinesh chooses, such as cooking, books, or coffee.
5. **Contact.** A generous closing composition with confirmed email, GitHub, and LinkedIn. Include a résumé download only when a current file is supplied. A subtle footer reveal is optional; the contact links must remain reachable on small screens.

### Motion rules

Use a short introductory reveal, a gentle pipeline transition on deliberate interaction, and the scroll-synced project index. Keep all essential content visible without JavaScript. Honour reduced motion, keep native scrolling, and provide touch equivalents. No loading gate, sound autoplay, cursor replacement, or mandatory hover interaction.

## Content evidence and gaps

### Confirmed from the user's request

- The old website is outdated and currently does not work.
- Azure was abandoned because of cost.
- The new identity should suit a data engineer.
- The supplied sites/reels are inspiration; do not copy their designs.
- Use Claude for coding, preferably a smaller model such as Haiku.

### Public-source candidates for the update

Checked on 28 November 2026; public profiles can lag reality. Confirm current employment, dates, location, contact details, and chosen projects before presenting the portfolio as current.

| Candidate | Evidence | Treatment |
| --- | --- | --- |
| Data Engineer, NPG Digital / Neue Pressegesellschaft, October 2025 onward | [Public GitHub profile](https://github.com/dineshpalli) | Candidate current role; confirm title and dates with Dinesh. Use only an approved public description of the work. |
| SelfAdapt research contribution | [Paper and author list](https://arxiv.org/abs/2508.11411) | Verified co-authorship as Dinesh R. Palli. Attribute paper results to the research team and distinguish Dinesh's contribution. |
| Cloud Resume Challenge | This repository and the user's explanation | A historical engineering case study, explicitly retired. Discuss cost and architecture lessons without presenting the Azure endpoint as live. |
| Azure medallion data pipeline | [Public GitHub profile](https://github.com/dineshpalli) | Candidate project only; verify its exact repository, scope, and individual contribution before featuring. |
| BI and biomedical work | Existing résumé plus public profile | Reconcile titles and dates. The profile calls the Olympus and Charité roles working-student positions; the old site uses broader titles. |

The current résumé ends its latest role in February 2025. It duplicates English and German markup and includes a precise residential address, an old portrait, broad skill lists, and an Azure-backed visitor counter. Replace this structure with curated evidence and current content. Do not transfer the residential address or old client-side API URL into the new site.

Do not treat forked repositories, aggregate project stars, or team-level research outcomes as proof of individual authorship or personal impact. Do not infer publishable project details from private employer work or other local repositories.

### Information still needed

- Current title, employer, dates, location at city/country level, and preferred public contact.
- Primary audience: prospective employers, collaborators, freelance clients, or personal showcase.
- Two to four projects, permitted details, exact contribution, and evidence for any numerical results.
- Current résumé/photo and whether German should be included in the first release.
- Whether the original domain is still owned and should be reused, when ready for deployment.

## Implementation approach

Begin with a standalone prototype in `frontend/redesign/`, preserving the old site as a reference until the design and content are settled. Plain HTML, CSS, and a small JavaScript module are sufficient for this prototype. Keep content separate from interaction logic so updates are easy. Avoid a framework, WebGL, or animation dependency unless a demonstrated requirement warrants it.

The existing GitHub Actions workflows deploy to Azure on matching pushes to `main`. Do not push the redesign to `main` during the prototype. Before production migration, replace or disable the retired deployment path as part of the chosen hosting change. No infrastructure commands are needed to design or preview the site.

### First prototype acceptance criteria

- Recognisable desktop and mobile designs at 1440, 768, and 390 CSS pixels, without horizontal overflow.
- Semantic navigation and headings, visible keyboard focus, usable touch targets, and a skip link.
- A working stage selector and project index; no buttons implying unavailable case studies or downloads.
- All copy grounded in approved content or visibly marked as provisional in the local draft.
- No fabricated business metrics, traffic, uptime, client logos, testimonials, or availability.
- Legible content with JavaScript disabled and with reduced motion requested.
- No request to the retired Azure API, analytics endpoint, or external font/CDN required for core rendering.
- Check runtime errors, internal links, missing assets, contrast, mobile layout, and keyboard interaction. Add targeted behaviour tests only where useful; old counter/theme tests do not verify the new design.
- Show a local preview and review it before deciding on production hosting.

## Historical first-prototype brief — superseded

The following first-prototype brief is retained as history. Do not execute it for current work: Dinesh has since requested Opus, an illustrated full career timeline and personal latte-art content. The current direction above takes precedence.

> Implement the first local Data in Motion portfolio prototype described in `docs/portfolio-redesign-brief.md`. Read this brief and the existing frontend as historical reference. Work only in `frontend/redesign/`; do not replace the old root page yet. Create a complete, responsive buildless site using HTML, CSS, and minimal JavaScript. Make the visual composition editorial and distinctive: large type, graphite/off-white/orange palette, broad asymmetric project panels, and one original SVG/CSS data pipeline. Implement a keyboard-accessible Ingest/Model/Deliver stage selector using clearly labelled illustrative data, plus a scroll-synced desktop project index. Essential content must render without JavaScript. Honour reduced motion and touch interaction. Use only verified and user-approved biography/project facts; keep remaining unconfirmed copy clearly provisional in this local draft. Do not invent numerical achievements, live telemetry, project links, job availability, or a résumé download. Do not copy the old API URL, private addresses, or credentials. Do not inspect secret/config files, private employer repositories, or unrelated local projects. Do not access Azure, provision infrastructure, install skills, commit, push, publish, or change GitHub workflows. Report files changed, how to preview, checks performed, and any remaining gaps. If blocked by permissions or missing information, report the exact blocker rather than fabricating a result.
