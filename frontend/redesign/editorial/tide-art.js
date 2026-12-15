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

const ellipse = (x, y, rx, ry, c, extra = "") =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${extra}/>`;
const rect = (x, y, w, h, r, c, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`;
const outline = (c, w) => `stroke="${c}" stroke-width="${w}"`;
const trace = (d, c, w, lag = 0) => line(d, c, w, `class="trace" pathLength="100" ${pause(lag)}`);
const pulse = (x, y, r, c, lag = 0) => dot(x, y, r, c, `class="sample" ${pause(lag)}`);
const packet = (d, c, w, delay) => line(d, c, w, `class="packet" pathLength="100" ${pause(delay)}`);
const graphBars = (values, base, step, width, colors) =>
  values
    .map((value, i) =>
      rect(
        i * step,
        base - value,
        width,
        value,
        width * 0.22,
        colors[i % colors.length],
        `class="tide-bar" ${pause(i * 0.33)}`,
      ),
    )
    .join("");

// A single warehouse processes six publishers' feeds and updates a shared report.
function newsroom() {
  const brandColors = [mint, blue, iris, "#6ee4ff", "#b9b8ff", "#66f7c7"];
  const pipelines = repeat(6, (i) => {
    const row = i % 3,
      right = i >= 3;
    const d = [
      "M87 73H111Q124 73 124 86V148Q124 169 145 179L194 202",
      "M87 187H105Q118 187 129 198L145 214Q155 224 171 224H196",
      "M87 300H108Q122 300 135 287L159 263Q168 254 192 254",
    ][row];
    return group(
      right ? "translate(480 0) scale(-1 1)" : "translate(0 0)",
      line(d, brandColors[i], 3, 'opacity=".5"') +
        packet(d, ice, 5, i * 0.48) +
        dot(100, [73, 187, 300][row], 5, navy, outline(brandColors[i], 2)),
    );
  });
  const papers = repeat(6, (i) => {
    const color = brandColors[i],
      row = i % 3;
    const photo =
      rect(9, 24, 32, 25, 1, color) +
      dot(31, 31, 4, ice) +
      path("M9 49V42L19 32L29 43L36 38L41 42V49Z", "#156693");
    return group(
      `translate(${i < 3 ? 18 : 388} ${[31, 145, 258][row]})`,
      rect(3, 4, 74, 84, 5, color, 'opacity=".66"') +
        rect(0, 0, 74, 84, 4, ink("news-page")) +
        line("M9 19H65", navy, 1.8) +
        rect(8, 7, 9, 9, 1, "#086f79") +
        line(`M23 11h${[40, 27, 34][row]}`, navy, 5) +
        group(i % 2 ? "translate(24 0)" : "translate(0 0)", photo) +
        group(
          i % 2 ? "translate(-38 0)" : "translate(0 0)",
          line("M47 26h18m-18 7h18m-18 7h18m-18 7h12", navy, 2.5),
        ) +
        line("M10 56h54M10 63h54M10 70h23M39 70h19", navy, 2.7) +
        rect(8, 75, 58, 4, 1, color, `class="headline" ${pause(i * 0.48)}`),
    );
  });
  const cylinder = repeat(3, (i) =>
    group(
      `translate(240 ${251 - i * 33})`,
      `<g class="tier tier-${i}">
    ${path("M-66 0V22A66 21 0 0 0 66 22V0Z", ink("warehouse-" + i))}
    ${ellipse(0, 0, 66, 21, i === 2 ? mint : "#328eaf", outline("#b4fff5", 1.6))}
    ${i === 2 ? ellipse(0, 0, 53, 14, ink("storage-top")) + ellipse(0, 0, 34, 8, "none", outline(ice, 1.5)) : ""}
    ${line("M-52 27Q-47 30 -39 31", ice, 3, 'opacity=".7"')}
    ${repeat(3, (j) => pulse(30 + j * 10, 30 - j * 1.6, 2.6, ice, i * 0.5 + j * 0.2))}
    </g>`,
    ),
  );
  const report = `<g class="report">
    ${rect(158, 51, 164, 92, 10, "#032039", outline(mint, 2))}
    ${line("M159 71H321", "#32627c", 1.6)}
    ${repeat(3, (i) => dot(170 + 9 * i, 61, 2.5, [mint, blue, iris][i]))}
    ${line("M282 61H311", mint, 2)}
    ${group("translate(171 0)", graphBars([17, 26, 20, 36, 32, 45, 38, 51], 132, 18, 11, [blue, "#416dc6", iris]))}
    ${line("M176 111L194 98L212 104L230 89L248 95L266 85L284 92L302 78", mint, 3)}
    ${pulse(302, 78, 4, ice)}
    </g>`;
  return (
    ocean("press-sea", "#114f70") +
    `<defs>${ramp("news-page", ice, "#beddf3")}${ramp("storage-top", "#04bda9", "#72eedf")}
      ${[
        ["#5d85f5", "#18418b"],
        ["#36d9ff", "#056bb9"],
        ["#4de8d3", "#047995"],
      ]
        .map(
          ([a, b], i) =>
            `<linearGradient id="warehouse-${i}"><stop stop-color="${a}"/><stop offset=".23" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
        )
        .join("")}</defs>` +
    pipelines +
    papers +
    spark(144, 36, 0.65) +
    spark(347, 287, 0.8) +
    spark(124, 239, 0.5) +
    ellipse(240, 302, 78, 20, "#02182d", 'opacity=".5"') +
    cylinder +
    repeat(3, (i) => {
      const d = `M${225 + i * 15} 185V118`;
      return line(d, teal, 3) + packet(d, ice, 4, i * 0.6);
    }) +
    report
  );
}

// Position the analytics panels in the same moving groups as the arms.
function chartPanel(index) {
  const frame = rect(-47, -39, 94, 78, 12, ink("news-panel"), outline(ice, 3));
  if (index === 0)
    return (
      frame +
      group("translate(-32 0)", graphBars([24, 37, 29, 53], 26, 17, 12, ["#116fb1", "#008a84", "#636acc"])) +
      line("M-35 27H34", navy, 3)
    );
  if (index === 1)
    return (
      frame +
      line("M-32 -25V25H32", navy, 3) +
      [
        [-21, 11],
        [-13, -5],
        [-3, 5],
        [6, -12],
        [18, -8],
        [27, -24],
      ]
        .map(([x, y], i) => pulse(x, y, 5, i % 2 ? "#005f72" : "#435bc4", i * 0.24))
        .join("")
    );
  return (
    frame +
    dot(0, 0, 24, "none", outline("#3153b4", 13)) +
    dot(
      0,
      0,
      24,
      "none",
      outline("#008576", 13) + ' class="donut-slice" pathLength="100" stroke-dasharray="42 58"',
    ) +
    dot(
      0,
      0,
      24,
      "none",
      outline("#1caff1", 13) + ' pathLength="100" stroke-dasharray="24 76" stroke-dashoffset="-44"',
    )
  );
}
function squid() {
  const arms = [
    "M206 216 C167 297 62 281 67 202 Q67 179 82 182",
    "M218 226 C209 298 130 260 111 314 Q103 344 135 333",
    "M233 225 C242 285 165 296 205 330",
  ];
  const stars = repeat(3, (i) =>
    group(
      ["translate(85 60) scale(.8)", "translate(402 60) scale(.8)", "translate(415 302) scale(.8)"][i],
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
  const collect = ["M85 82L78 132", "M402 82L402 130", "M391 307Q364 291 345 333"]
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
      ${
        i === 0
          ? group("translate(74 150)" + (side ? " scale(-1 1)" : ""), chartPanel(side)) +
            line("M67 203Q67 178 86 184", ink("arm-ink"), 16)
          : ""
      }
    </g>`,
        )
        .join(""),
    ),
  );
  const fin = "M230 57 Q161 85 146 160 Q140 191 183 175Z";
  return (
    ocean("squid-sea", "#114f72") +
    `
    <defs>${ramp("news-panel", ice, "#bef0fa")}${ramp("squid-ink", "#bdfff0", mint, "#22c7d6", "#3175da")}${ramp("arm-ink", mint, blue, "#8879f3")}</defs>
    ${stars}<g class="collect">${collect}</g>${spark(358, 56)}${spark(64, 286, 0.75)}${spark(178, 32, 0.5)}
    <g class="float">
      ${limbs}
      ${group("translate(240 312)", chartPanel(2))}
      ${line("M178 309Q184 285 202 298M302 309Q296 285 278 298", blue, 16)}
      ${path(fin, iris)}${group("translate(480 0) scale(-1 1)", path(fin, iris))}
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
                [mint, blue, iris][i % 3],
                `fill-opacity=".22" stroke="${ice}" stroke-width="4" stroke-dasharray="9 6" class="contour-run"`,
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
const germ = dot(0, 0, 13, blue) + dot(1, 0, 8, teal) + dot(-2, -2, 5, mint);
const frame =
  rect(16, 23, 68, 52, 5, "#10395d", outline(ice, 3)) +
  line("M16 33H84", ice, 2) +
  repeat(3, (i) => dot(23 + i * 6, 28, 1.7, [mint, blue, iris][i]));
const ripple = (x, y, c) => dot(x, y, 7, "none", outline(c, 2) + ' class="ping"');
const cross = (x, y, c) => line(`M${x - 6} ${y}h12m-6 -6v12`, c, 4);
const tick = (x, y) => group(`translate(${x} ${y})`, dot(0, 0, 11, teal) + trace("M-5 0L-1 4L6 -4", ice, 3));
const audience = repeat(3, (i) =>
  group(
    `translate(${31 + i * 19} 72)`,
    dot(0, 0, 5, i === 1 ? mint : iris) + path("M-8 12Q0 0 8 12", i === 1 ? mint : iris),
  ),
);
function latte() {
  // Opposing leaf pairs open as the milk meets the coffee.
  const fern =
    path("M45 46C34 39 42 37 45 41C48 37 56 39 45 46", ice) +
    line("M45 45V69", ice, 1.7) +
    repeat(2, (i) =>
      group(
        i ? "translate(90 0) scale(-1 1)" : "translate(0 0)",
        path(
          "M44 52C40 46 36 48 32 44C32 51 39 51 44 52M44 59C39 52 33 55 27 49C27 56 35 58 44 59M44 66C38 59 30 63 25 55C25 63 35 66 44 66",
          ice,
        ),
      ),
    );
  return (
    ellipse(45, 76, 32, 8, "#234e83") +
    line("M70 54C93 43 90 72 65 70", mint, 5) +
    path("M16 54Q19 81 45 81T74 54Z", blue) +
    ellipse(45, 54, 30, 19, ice) +
    ellipse(45, 54, 26, 17, "#13415b") +
    move("rosetta", fern) +
    move(
      "jug",
      line("M77 20Q89 20 83 32L76 35", ice, 3) +
        path("M47 24L65 11L81 18L75 36Q72 42 55 30Z", iris) +
        path("M47 24L65 11L68 16L57 29Z", ice),
    ) +
    line("M49 24Q43 30 45 43", ice, 3.8, 'class="milk-stream" pathLength="100"')
  );
}
function immunity() {
  const rim = "M50 12Q65 23 80 24Q83 68 50 86Q17 68 20 24Q35 23 50 12Z";
  const veins = "M50 74V28M50 62L68 47M50 48L39 39M50 55L62 38M50 66L33 52";
  return (
    path(rim, "#123e66", outline(blue, 2.4)) +
    path("M50 77Q12 54 50 23Q88 54 50 77", teal) +
    path("M50 77Q12 54 50 23Z", mint) +
    line(veins, navy, 2.5) +
    trace(veins, ice, 2.5) +
    line(rim, mint, 4, 'class="protection" pathLength="100"') +
    move("deflect", dot(78, 26, 6, iris) + cross(78, 26, navy) + dot(85, 37, 2.5, iris))
  );
}

const miniatures = {
  npg: () =>
    repeat(3, (i) =>
      group(
        `translate(15 ${22 + i * 21})`,
        rect(0, 0, 17, 17, 2, ice) + line("M3 4H14M3 9H8M3 13H14", navy, 2),
      ),
    ) +
    repeat(3, (i) => {
      const d = `M33 ${30 + i * 21}Q44 ${30 + i * 21} 44 51H59`;
      return line(d, blue, 2) + packet(d, ice, 3, i * 0.75);
    }) +
    repeat(3, (i) =>
      group(
        `translate(67 ${59 - i * 11})`,
        path("M-16 0V10Q0 21 16 10V0Z", [iris, blue, teal][i]) + ellipse(0, 0, 16, 6, mint),
      ),
    ) +
    tick(76, 67),
  seedalive: () =>
    ellipse(43, 75, 27, 6, "#1d5992") +
    path("M31 65Q61 53 55 71Q38 81 31 65", iris) +
    move(
      "sprout",
      line("M43 69V43", mint, 4) +
        group("translate(42 56) scale(-.84 .84)", leaf) +
        group("translate(42 47)", leaf),
    ) +
    trace("M18 45Q14 15 45 15T80 48", ice, 2.5) +
    dot(80, 48, 4, blue) +
    ripple(80, 48, blue),
  coffee: latte,
  olympus: () =>
    frame +
    cross(29, 46, mint) +
    line("M23 58h16M23 65h12", ice, 2.5) +
    group("translate(46 0)", graphBars([15, 23, 30], 69, 11, 7, [iris, blue, mint])) +
    tick(74, 70),
  "helmholtz-munich": () =>
    repeat(3, (i) =>
      group(
        ["translate(51 30)", "translate(30 64)", "translate(70 64)"][i],
        dot(0, 0, 17, "none", outline([mint, blue, iris][i], 1.7) + ' stroke-dasharray="3 3"') +
          repeat(5, (j) =>
            group(
              `rotate(${j * 72})`,
              dot(0, 9, 3.6, [mint, blue, iris][i], `class="cluster" ${pause(j * 0.05)}`),
            ),
          ),
      ),
    ),
  "helmholtz-imaging": () =>
    rect(21, 19, 54, 54, 6, "#214572", outline(iris, 3)) +
    rect(28, 26, 54, 54, 6, navy, outline(ice, 2.5)) +
    group("translate(46 46)", germ) +
    group("translate(65 62) scale(.8)", germ) +
    move("scan", line("M23 53H85", mint, 3)) +
    tick(73, 72),
  hpi: () =>
    rect(18, 18, 64, 43, 4, "#163f64", outline(ice, 3)) +
    path("M22 56L39 35L52 50L60 43L77 56Z", blue) +
    dot(65, 30, 6, mint) +
    trace("M55 39V21H75V39Z", mint, 2.5) +
    move("pointer", line("M43 67L62 35", iris, 3)) +
    audience,
  "helmholtz-thesis": () =>
    repeat(3, (i) => group(`translate(24 ${28 + 22 * i}) scale(.67)`, germ)) +
    repeat(3, (i) => {
      const d = `M34 ${28 + i * 22}L50 50L65 ${30 + i * 20}`;
      return line(d, blue, 2) + packet(d, ice, 3, i * 0.7);
    }) +
    repeat(3, (i) =>
      group(
        `translate(71 ${30 + i * 20})`,
        repeat(4, (j) => group(`rotate(${j * 90})`, pulse(0, 6, 3.4, [mint, iris, blue][i], j * 0.25))),
      ),
    ),
  charite: () =>
    group("translate(36 41)", germ) +
    group("translate(57 52) scale(.73)", germ) +
    trace("M23 35Q34 16 47 30T40 56T23 35Z", ice, 2.3) +
    move("inspect", line("M62 63L77 78", blue, 9) + dot(44, 44, 27, "none", outline(mint, 4))),
  icb: () =>
    rect(18, 18, 64, 43, 4, "#163f64", outline(ice, 3)) +
    line("M26 27Q33 40 43 30T57 40T74 47", mint, 3.5) +
    repeat(6, (i) => line(`M${[28, 35, 42, 49, 56, 64][i]} ${[30, 34, 32, 29, 39, 47][i]}l-4 8`, iris, 2.4)) +
    packet("M26 27Q33 40 43 30T57 40T74 47", ice, 4, 0) +
    ripple(64, 46, ice) +
    audience,
  "lmu-immunity": immunity,
  "lmu-genomics": () =>
    line("M24 23C24 50 76 52 76 79", blue, 4) +
    line("M76 23C76 50 24 52 24 79", mint, 4) +
    line("M29 27H71M37 36H63M37 66H63M29 75H71", iris, 2) +
    packet("M76 23C76 50 24 52 24 79", ice, 4, 0) +
    move(
      "bee",
      move("wings", ellipse(43, 42, 7, 9, ice) + ellipse(56, 42, 7, 9, ice)) +
        ellipse(49, 51, 14, 9, mint, outline(navy, 2)) +
        line("M44 44V58M52 44V58", navy, 4) +
        dot(61, 50, 5, navy) +
        dot(62, 49, 1.8, ice),
    ),
  scverse: () =>
    repeat(3, (i) =>
      group(
        `translate(${25 + i * 24} 67)`,
        rect(-9, -7, 18, 15, 2, ice) +
          repeat(3, (j) => pulse(-5 + j * 5, [3, -2, 1][j], 2.2, teal, i * 0.38 + j * 0.25)),
      ),
    ) +
    move(
      "swim",
      repeat(3, (i) => line(`M${38 + i * 12} 43Q${33 + i * 18} 57 ${25 + i * 24} 62`, blue, 5)) +
        path("M50 13Q28 22 28 44Q50 56 72 44Q72 22 50 13", mint) +
        [41, 59].map((x) => dot(x, 37, 7, ice) + dot(x, 37, 4.5, navy)).join(""),
    ),
  "lmu-biotech": () =>
    path("M42 35C6 26 15 63 42 81C72 63 77 26 42 35", iris) +
    path("M42 35Q17 37 19 24Q35 20 42 32Q48 16 64 22Q63 39 42 35", mint) +
    line("M42 33V17", mint, 4) +
    repeat(3, (i) => dot(30 + i * 12, 48, 2, navy)) +
    dot(36, 59, 2, navy) +
    dot(48, 59, 2, navy) +
    move(
      "insect",
      move("wings", ellipse(66, 37, 4, 8, ice) + ellipse(76, 37, 4, 8, ice)) +
        ellipse(71, 44, 8, 5, teal) +
        dot(65, 45, 4, mint),
    ),
  chegg: () =>
    rect(14, 22, 47, 37, 9, iris) +
    path("M22 58V68L34 58", iris) +
    line("M28 36C28 25 46 27 42 36Q35 40 35 44", navy, 4) +
    dot(35, 51, 2.4, navy) +
    move(
      "reply",
      rect(43, 43, 42, 30, 8, mint) + path("M76 72V81L65 72", mint) + trace("M54 57L61 64L74 51", navy, 4),
    ),
  impakter: () =>
    group(
      "rotate(-16 46 47)",
      path("M24 45L33 75H43L37 45Z", iris) +
        rect(16, 34, 20, 20, 5, blue) +
        path("M29 34L60 21V66L29 54Z", mint) +
        ellipse(60, 43, 6, 22, teal) +
        repeat(2, (i) =>
          line(
            `M${70 + i * 7} ${34 - i * 5}q${8 + i * 6} ${9 + i * 5} 0 ${18 + i * 10}`,
            ice,
            3,
            `class="broadcast" ${pause(1.4 - i * 0.38)}`,
          ),
        ),
    ) + group("translate(50 0)", graphBars([7, 13, 21], 76, 10, 7, [iris, blue, mint])),
  kvk: () =>
    path("M18 67Q50 49 82 67L71 77Q50 89 29 77Z", "#145484") +
    line("M42 61L32 78M50 61V82M58 61L68 77", blue, 2.5) +
    move(
      "sprout",
      line("M38 66V21", ice, 2.5) +
        repeat(3, (i) =>
          group(
            `translate(38 ${39 + i * 9})`,
            path("M0 0Q-15 0 -15 -15Q-3 -14 0 0", mint) + path("M0 0Q15 0 15 -15Q3 -14 0 0", teal),
          ),
        ) +
        path("M38 33Q26 24 38 14Q50 24 38 33", ice),
    ) +
    trace("M55 54L62 43L68 48L78 29L70 31M78 29L81 38", mint, 3),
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
