// Build the scenes once, then let CSS handle motion.
const navy = "#061b34",
  ice = "#edfffa",
  mint = "#79efda",
  teal = "#0baea9",
  blue = "#32bafb",
  iris = "#a0afff";
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const dot = (x, y, r, c, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, c, w, extra = "") =>
  path(d, "none", `stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}`);
const group = (transform, inner, extra = "") => `<g transform="${transform}" ${extra}>${inner}</g>`;
const ramp = (id, ...colors) =>
  `<linearGradient id="${id}" x2=".6" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const ink = (id) => `url(#${id})`;
const spark = (x, y, s = 1, c = ice) =>
  group(
    `translate(${x} ${y}) scale(${s})`,
    path("M0 -12 Q1 0 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 0 0 -12", c),
    'class="glimmer"',
  );
const pause = (delay) => `style="--lag:-${delay}s"`;
function ocean(id, glow) {
  return `<defs>
    <radialGradient id="${id}" cx=".48" cy=".45" r=".72">
      <stop stop-color="${glow}"/><stop offset="1" stop-color="#051831"/>
    </radialGradient>
    <pattern id="${id}-dots" width="16" height="16" patternUnits="userSpaceOnUse">
      ${dot(8, 8, 1, "#a3eeff", 'opacity=".18"')}
    </pattern>
  </defs><rect width="480" height="375" fill="${ink(id)}"/>
    <rect width="480" height="375" fill="${ink(id + "-dots")}"/>`;
}

// Six feeds converge beneath the front page. The layers spread out on hover.
function newsroom() {
  const routes = [
    "M-6 59H69L162 120H250",
    "M-6 185H170",
    "M-6 323H68L176 261H278",
    "M486 44H396L301 99H241",
    "M486 181H298",
    "M486 329H406L312 267H217",
  ];
  const nodes = [
    [69, 59],
    [35, 185],
    [68, 323],
    [396, 44],
    [444, 181],
    [406, 329],
  ];
  const leads = routes
    .map(
      (d, i) => `
    ${line(d, i % 2 ? blue : mint, 2, 'opacity=".55"')}
    ${line(d, ice, 4, `class="packet" pathLength="100" ${pause(i * 0.47)}`)}
    ${dot(...nodes[i], 7, navy, `stroke="${mint}" stroke-width="2"`)}
    ${dot(...nodes[i], 3, mint)}`,
    )
    .join("");
  const plane = "matrix(.84 -.36 .61 .66 69 121)";
  const page = "M0 0H224V247H0Z";
  const layer = (offset, top, edge, cls) =>
    group(
      `translate(0 ${offset})`,
      path("M69 121v10l151 163 188-81v-10L220 284Z", edge) +
        group(
          plane,
          path(page, top, 'stroke="#94fff6" stroke-width="1.5"') +
            repeat(8, (i) => line(`M15 ${31 + i * 25}H209`, navy, 2, 'opacity=".32"')),
        ),
      `class="${cls}"`,
    );
  const copy = (x, y, w, n) =>
    repeat(n, (i) => line(`M${x} ${y + i * 7}h${i === n - 1 ? w * 0.66 : w}`, navy, 2.4, 'opacity=".73"'));
  const paper = `
    <defs>${ramp("paper-ink", ice, "#cfedf3", "#a1cff0")}${ramp("sky-ink", blue, mint)}</defs>
    ${path(page, ink("paper-ink"), 'stroke="white" stroke-width="2"')}
    <text x="112" y="46" font-family="Newsreader, Georgia, serif" font-weight="800" text-anchor="middle" font-size="41" letter-spacing="-2" fill="${navy}">The Daily</text>
    ${line("M14 55H210M14 60H210", navy, 2)}
    <rect x="14" y="73" width="124" height="89" fill="url(#sky-ink)"/>
    ${dot(98, 105, 20, ice, 'class="sunrise"')}
    ${path("M14 122L57 91L101 134L138 110V162H14Z", "#157fab")}
    ${path("M14 143L45 124L73 143L113 117L138 139V162H14Z", navy)}
    ${path("M14 145Q42 159 84 146T138 146V162H14Z", teal)}
    ${line("M75 151h17m-23 5h10", ice, 2)}
    ${line("M151 76h57m-57 8h42", navy, 5)}
    ${copy(151, 96, 57, 10)}
    ${line("M15 176H209", navy, 3)}
    ${[15, 83, 151].map((x) => copy(x, 187, 57, 7)).join("")}
    ${line("M15 238H209", navy, 1.5)}`;
  return (
    ocean("press-sea", "#0d5774") +
    leads +
    spark(135, 53, 0.8) +
    spark(378, 272, 0.9) +
    spark(35, 251, 0.55) +
    `<g class="float">
      ${layer(45, "#155491", "#0c3970", "base-layer")}
      ${layer(24, "#089ea9", "#04687d", "mid-layer")}
      <g class="front-layer">
        ${path("M69 121v12l151 163 188-81v-12L220 284Z", "#5386bb")}
        ${line("M71 128L220 289L406 209", ice, 2)}
        ${group(plane, paper)}
      </g>
    </g>`
  );
}

// Squidpy: three dot clouds become a single spatial network.
function squid() {
  const arms = [
    "M206 216 C168 299 106 255 89 204 S35 165 49 204",
    "M218 226 C209 298 130 260 111 314 Q103 344 135 333",
    "M233 225 C243 304 168 304 197 353",
  ];
  const stars = repeat(3, (i) =>
    group(
      ["translate(87 91)", "translate(406 121)", "translate(417 306)"][i],
      line("M-30 6L-8 -25L23 -13L33 13L0 28Z M-30 6L23 -13L0 28L-8 -25", mint, 1.4, 'opacity=".6"') +
        [
          [-30, 6],
          [-8, -25],
          [23, -13],
          [33, 13],
          [0, 28],
        ]
          .map(([x, y], j) =>
            dot(x, y, j === 2 ? 7 : 4, j % 2 ? iris : mint, `class="sample" ${pause(j * 0.3 + i)}`),
          )
          .join(""),
    ),
  );
  const collect = ["M87 119Q19 130 49 204", "M398 144Q453 144 431 204", "M387 312Q361 288 345 333"]
    .map(
      (d, i) =>
        line(d, mint, 2, 'stroke-dasharray="3 7"') +
        line(d, ice, 5, `class="packet" pathLength="100" ${pause(i * 0.6)}`),
    )
    .join("");
  const limbs = repeat(2, (side) =>
    group(
      side ? "translate(480 0) scale(-1 1)" : "translate(0 0)",
      arms
        .map(
          (d, i) => `<g class="arm" ${pause(i * 0.45 + side * 0.25)}>
      ${line(d, ink("arm-ink"), 21 - i * 2)}
      ${line(d, ice, 4, 'stroke-dasharray="1 13" opacity=".8"')}
    </g>`,
        )
        .join(""),
    ),
  );
  const fin = "M230 57 Q161 85 146 160 Q140 191 183 175Z";
  return (
    ocean("squid-sea", "#114f72") +
    `
    <defs>${ramp("squid-ink", "#bdfff0", mint, "#22c7d6", "#3175da")}${ramp("arm-ink", mint, blue, "#8879f3")}</defs>
    ${stars}<g class="collect">${collect}</g>${spark(358, 56)}${spark(64, 286, 0.75)}${spark(178, 32, 0.5)}
    <g class="float">
      ${limbs}${path(fin, iris)}${group("translate(480 0) scale(-1 1)", path(fin, iris))}
      ${path("M240 34 C213 34 172 107 169 178 C166 231 204 243 240 243 C276 243 314 231 311 178 C308 107 267 34 240 34", ink("squid-ink"))}
      ${line("M192 128 Q199 97 215 78", ice, 8, 'opacity=".8"')}
      ${dot(223, 67, 4, ice)}
      ${repeat(3, (i) => dot(255 + i * 11, 105 + i * 9, 3 + i * 0.6, teal))}
      <g class="blink">
        ${[208, 272].map((x) => dot(x, 177, 24, ice)).join("")}
        <g class="pupils">${[208, 272].map((x) => dot(x, 177, 13, navy) + dot(x + 4, 172, 4, ice)).join("")}</g>
      </g>
      ${line("M231 203Q240 213 249 203", navy, 4)}
    </g>`
  );
}

// A moving field of view reveals the segmentation contours over the sample.
function microscopy() {
  const cellShape = "M-72 -20 C-70 -67 -22 -73 8 -67 S77 -51 71 -6 S56 62 12 70 S-82 56 -72 -20Z";
  const sample = [
    [226, 183, 1.14, 10],
    [85, 89, 0.85, -50],
    [87, 241, 0.71, 91],
    [174, 341, 0.85, 60],
    [314, 338, 0.9, -45],
    [395, 206, 1, 1],
    [336, 48, 0.84, 30],
    [189, 13, 0.83, 110],
    [464, 69, 0.65, 40],
    [463, 347, 0.68, 28],
    [-18, 169, 0.61, 60],
    [27, 349, 0.64, 82],
  ];
  const draw = (edges) =>
    sample
      .map(([x, y, s, a], i) =>
        group(
          `translate(${x} ${y}) rotate(${a}) scale(${s})`,
          edges
            ? path(
                cellShape,
                "none",
                `stroke="${ice}" stroke-width="4" stroke-dasharray="9 6" class="contour-run"`,
              )
            : `<g class="specimen" ${pause(i * 0.62)}>
      ${path(cellShape, ink("cell-" + (i % 3)), `stroke="${i % 3 ? blue : mint}" stroke-width="2"`)}
      ${group("scale(.9)", path(cellShape, "none", 'stroke="white" opacity=".32" stroke-width="2"'))}
      ${repeat(27, (j) => dot(Math.sin(j * 4) * (36 + j * 0.9), Math.cos(j * 4) * (36 + j * 0.9), (j % 3) + 1, ice, 'opacity=".58"'))}
      ${dot(-5, -4, 30, navy, 'opacity=".69"')}${dot(-5, -3, 23, ink("nucleus"))}
      ${dot(-12, -10, 8, ice, 'opacity=".55"')}${dot(5, 10, 3, mint)}
    </g>`,
        ),
      )
      .join("");
  return (
    ocean("cell-sea", "#134970") +
    `
    <defs>
      ${ramp("cell-0", "#86fff1", "#18b4be", "#076585")}${ramp("cell-1", "#61dcfc", "#1570af", "#0a305f")}
      ${ramp("cell-2", "#a3acff", "#4659a3", "#102961")}${ramp("nucleus", blue, "#344eab", navy)}
      <clipPath id="scope"><circle class="follow" cx="226" cy="183" r="115"/></clipPath>
    </defs>
    ${draw(false)}
    <g clip-path="url(#scope)">${draw(true)}</g>
    <g class="follow">
      ${dot(226, 183, 116, "none", `stroke="${navy}" stroke-width="10"`)}
      ${dot(226, 183, 116, "none", `stroke="${ice}" stroke-width="5"`)}
      ${repeat(4, (i) => group(`rotate(${i * 90} 226 183)`, line("M226 52v26", ice, 4)))}
      ${line("M133 143A102 102 0 0 1 190 88", ice, 7, 'opacity=".48"')}
    </g>`
  );
}

// Small illustrations use a separate 100-unit artboard for legibility.
const move = (kind, inner) => `<g class="mini-${kind}">${inner}</g>`;
const leaf = path("M0 0Q-5 -29 30 -28Q31 3 0 0", mint) + line("M0 0L17 -16", teal, 2.5);
const bars = repeat(
  3,
  (i) =>
    `<rect class="mini-grow" x="${48 + 10 * i}" y="${59 - i * 9}" width="7" height="${13 + i * 9}" rx="2" fill="${[iris, blue, mint][i]}" ${pause(i * 0.19)}/>`,
);
const germ = dot(0, 0, 13, blue) + dot(1, 0, 8, teal) + dot(-2, -2, 5, mint);
const lid =
  path("M21 27Q35 21 50 32Q65 21 79 27V69Q65 65 50 75Q35 65 21 69Z", ice) + line("M50 32V74", teal, 3);
const strands =
  line("M29 20C29 51 71 49 71 80", mint, 6) +
  line("M71 20C71 51 29 49 29 80", blue, 6) +
  line("M36 27H64M41 36H59M41 64H59M36 73H64", iris, 3);
const miniatures = {
  npg: () =>
    group(
      "rotate(-12 50 50)",
      path("M27 29H80V80H27Z", blue) +
        move(
          "lift",
          path("M21 22H73V74H21Z", ice) +
            line("M29 31H65", navy, 5) +
            path("M28 39H46V55H28Z", teal) +
            line("M53 41H66M53 48H66M53 55H66M29 62H65M29 68H54", navy, 2.8),
        ),
    ),
  seedalive: () =>
    path("M23 70Q50 58 77 70Q50 89 23 70", blue) +
    move(
      "sprout",
      line("M50 70V45", mint, 4) +
        group("translate(49 55) scale(-.91 .91)", leaf) +
        group("translate(49 47)", leaf),
    ),
  coffee: () =>
    line("M66 46Q92 42 79 59Q76 63 65 63", blue, 6) +
    path("M21 43H71Q72 74 46 74Q21 74 21 43", mint) +
    line("M20 77H78", ice, 4) +
    repeat(3, (i) =>
      line(`M${35 + i * 11} 35q4 -5 0 -9t0 -9`, ice, 3, `class="mini-steam" ${pause(i * 0.36)}`),
    ),
  olympus: () => line("M22 42V74H78", ice, 3) + line("M22 31H42M32 21V41", mint, 8) + bars,
  "helmholtz-munich": () =>
    move(
      "orbit",
      repeat(6, (i) => group(`rotate(${i * 60} 50 50)`, dot(50, 26, 10, [blue, iris, mint][i % 3]))),
    ) + dot(50, 50, 9, ice),
  "helmholtz-imaging": () =>
    dot(50, 50, 32, "#144a78", `stroke="${iris}" stroke-width="3"`) +
    group("translate(39 41)", germ) +
    group("translate(62 55) scale(.8)", germ) +
    move("scan", line("M18 45H82", ice, 4)),
  hpi: () =>
    lid +
    move("turn", path("M50 32Q60 18 73 18V61Q60 62 50 75Z", mint)) +
    line("M28 36L42 39M28 45L42 48M28 54L42 57", navy, 3),
  "helmholtz-thesis": () =>
    line("M26 35L48 52L73 28M48 52L64 74M48 52L31 72", blue, 3) +
    [
      [26, 35],
      [48, 52],
      [73, 28],
      [64, 74],
      [31, 72],
    ]
      .map(([x, y], i) =>
        dot(x, y, i === 1 ? 10 : 7, i % 2 ? mint : iris, `class="sample" ${pause(i * 0.19)}`),
      )
      .join(""),
  charite: () =>
    group("translate(43 43)", germ) +
    move(
      "inspect",
      line("M59 59L77 77", blue, 10) + dot(43, 43, 23, "none", `stroke="${ice}" stroke-width="5"`),
    ),
  icb: () => lid + move("lift", line("M28 51H35L40 41L46 59L54 37L61 51H72", navy, 4)),
  "lmu-immunity": () =>
    path("M50 14Q67 27 79 26Q79 67 50 83Q21 67 21 26Q34 25 50 14", blue) +
    move("sprout", group("translate(37 63)", leaf)),
  "lmu-genomics": () => move("twist", strands),
  scverse: () =>
    move(
      "swim",
      repeat(3, (i) => line(`M${34 + i * 16} 53q-10 18 -14 11`, mint, 6)) +
        path("M50 13Q28 22 25 52Q50 70 75 52Q72 22 50 13", mint) +
        [40, 60].map((x) => dot(x, 44, 8, ice) + dot(x, 44, 5, navy)).join(""),
    ),
  "lmu-biotech": () =>
    move(
      "sway",
      path("M50 35C14 26 19 63 50 83C81 63 86 26 50 35", iris) +
        path("M50 35Q25 37 23 22Q43 20 50 32Q56 16 77 22Q71 39 50 35", mint) +
        line("M50 33V17", mint, 4) +
        repeat(3, (i) => dot(37 + i * 13, 48, 2, navy)) +
        dot(44, 59, 2, navy) +
        dot(56, 59, 2, navy),
    ),
  chegg: () =>
    line("M33 73L49 48L42 25L63 19", ice, 4) +
    line("M23 76H57", blue, 6) +
    move("shine", path("M58 41L44 68H84L70 41Z", mint, 'opacity=".5"')) +
    path("M47 42Q63 1 80 42Z", mint),
  impakter: () =>
    move(
      "fly",
      path("M14 43L84 19L59 79L46 59L34 71L33 53Z", ice) +
        path("M33 53L84 19L46 59L34 71Z", blue) +
        path("M46 59L84 19L59 79Z", mint),
    ),
  kvk: () =>
    line("M50 80V29", ice, 3) +
    move(
      "sway",
      repeat(3, (i) =>
        group(
          `translate(50 ${49 + i * 11})`,
          path("M0 0Q-22 0 -22 -21Q-4 -18 0 0", mint) + path("M0 0Q22 0 22 -21Q4 -18 0 0", blue),
        ),
      ) + path("M50 39Q34 26 50 13Q66 26 50 39", ice),
    ),
};

const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const inView = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle("in-view", entry.isIntersecting);
});
function track(art) {
  const svg = art.querySelector("svg");
  const pupils = svg.querySelector(".pupils");
  const lens = svg.querySelectorAll(".follow");
  if (!pupils && !lens.length) return;
  function reset() {
    art.style.removeProperty("--dx");
    art.style.removeProperty("--dy");
  }
  art.addEventListener("pointermove", (e) => {
    if (!motion.matches || e.pointerType === "touch") return;
    const matrix = (pupils?.closest(".float") || svg).getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    const dx = p.x - (pupils ? 240 : 226),
      dy = p.y - (pupils ? 177 : 183);
    const k = pupils ? 9 / Math.max(30, Math.hypot(dx, dy)) : 0.37;
    art.style.setProperty("--dx", dx * k + "px");
    art.style.setProperty("--dy", dy * k + "px");
  });
  art.addEventListener("pointerleave", reset);
  art.addEventListener("pointercancel", reset);
  motion.addEventListener("change", reset);
}

const projects = { "press-art": newsroom, "squid-art": squid, "lens-art": microscopy };
for (const art of document.querySelectorAll(".project-art")) {
  const role = art.classList.contains("role-art");
  const key = art.dataset.art;
  const draw = role ? miniatures[key] : projects[key];
  if (!draw) continue;
  const scene = role
    ? dot(50, 50, 49, navy) + spark(80, 24, 0.38) + spark(16, 63, 0.32, blue) + draw()
    : draw();
  art.innerHTML = `<svg aria-hidden="true" focusable="false" viewBox="0 0 ${role ? "100 100" : "480 375"}">${scene}</svg>`;
  art.classList.add("tide-scene");
  if (!role) {
    inView.observe(art);
    track(art);
  }
}
