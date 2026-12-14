// The same three illustrations appear uncropped in Experience. Share the
// original SVG definitions, but give each instance independent motion.
document.querySelectorAll(".role-art svg[data-source]").forEach((overlay) => {
  const source = document.getElementById(overlay.dataset.source);
  if (!source) return;
  for (const layer of source.children) {
    if (layer.localName !== "defs") overlay.append(layer.cloneNode(true));
  }
  const thumbnail = overlay.closest(".role-art").querySelector("img");
  overlay.querySelectorAll("image").forEach((image) => {
    image.setAttribute("href", thumbnail.getAttribute("src"));
  });
});

// Track in the source artwork's coordinates, including its responsive crop.
const projectMotion = matchMedia("(prefers-reduced-motion: no-preference)");
document.querySelectorAll(".project-art").forEach((art) => {
  const gaze = art.querySelector("[data-gaze]");
  const lens = art.querySelector("[data-lens]");
  if (!gaze && !lens) return;
  const svg = art.querySelector("svg");

  function track(event) {
    if (!projectMotion.matches || event.pointerType === "touch") return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const dx = point.x - (gaze ? 481 : 346);
    const dy = point.y - (gaze ? 459 : 580);
    const distance = Math.hypot(dx, dy);
    if (gaze) {
      // Keep both pupils inside their eyes, even over the far corners.
      const factor = 16 / Math.max(distance, 85);
      gaze.style.transform = `translate(${dx * factor}px, ${dy * factor}px)`;
    } else {
      // Compensate for the 28% zoom, staying inside the original lens rim.
      const factor = -0.28 * Math.min(1, 115 / distance);
      lens.style.setProperty("--pan-x", `${dx * factor}px`);
      lens.style.setProperty("--pan-y", `${dy * factor}px`);
    }
  }

  function reset() {
    gaze?.style.removeProperty("transform");
    lens?.style.removeProperty("--pan-x");
    lens?.style.removeProperty("--pan-y");
  }
  art.addEventListener("pointerenter", track);
  art.addEventListener("pointermove", track);
  art.addEventListener("pointerleave", reset);
  art.addEventListener("pointercancel", reset);
});
