# Optional portfolio motion study

Serve `frontend` as usual. Open `/redesign/editorial/?motion` for the interactive version,
`/redesign/editorial/?motion=demo` for the walkthrough, or omit the query for the original.
The experiment is opt-in. The original does not download the React bundle.

To refresh the local bundle, copy this directory to an empty temporary directory, run
`npm ci --ignore-scripts` and `node build.mjs`, then copy both files in `dist/` back into
`frontend/redesign/editorial/motion/`. The builder verifies the registry sources and uses
the original Magic UI Blur Fade, Dock and Animated Beam and Aceternity 3D Card.
The timeline adapts the [Aceternity Timeline](https://ui.aceternity.com/components/timeline)
to the existing native disclosures. The comparison uses the site's NumberFlow custom element.
