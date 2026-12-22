# Local assets

The static site serves these files directly, including offline previews. Each distribution's license is alongside it.

- NumberFlow 0.6.2 (including esm-env 1.2.2), the vanilla custom element for the coverage comparison. Bundle in a temporary directory with npm and esbuild as shown below.
- Radix Colors 3.0.0, unmodified `sage.css` for secondary text and rules.
- Fontsource variable Newsreader 5.3.1 (Latin standard normal, Latin weight italic) and Public Sans 5.3.1 (Latin weight normal). The WOFF2 binaries are unchanged and renamed for local use.

To reproduce the JavaScript, run these commands in an empty temporary directory and copy the resulting number-flow.js here.

```sh
npm install --ignore-scripts --save-exact number-flow@0.6.2 esm-env@1.2.2 esbuild@0.28.2
./node_modules/.bin/esbuild node_modules/number-flow/dist/index.mjs --bundle --format=esm --minify --outfile=number-flow.js
```
