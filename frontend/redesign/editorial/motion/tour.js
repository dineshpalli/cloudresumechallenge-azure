// Local walkthrough only. Never activate links or write visitor preferences.
const scenes = [
  ["Name & contacts", ".hero", 4900],
  ["Project tilt", ".projects .project-art", 4800],
  ["NumberFlow", ".coverage", 4800],
  ["Pipeline", ".platform-flow", 5400],
  ["Career timeline", "#journey", 6200],
];
const query = selector => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const bar = document.createElement("nav");
bar.className = "motion-tour";
bar.setAttribute("aria-label", "Motion preview");
bar.innerHTML = `
  <button type="button" class="play" aria-label="Pause tour"></button>
  <span aria-live="polite"></span>
  <button type="button" aria-label="Previous effect">‹</button>
  <button type="button" aria-label="Next effect">›</button>
  <a href="./?motion" aria-label="Exit tour and explore freely">Explore ↗</a>`;
document.body.append(bar);
const [play, prev, next] = bar.querySelectorAll("button");
const label = bar.querySelector("span");
const pointer = document.createElement("div");
pointer.className = "tour-pointer";
pointer.hidden = true;
document.body.append(pointer);

let scene = 0;
let frame;
let cleanup;
function stop() {
  cancelAnimationFrame(frame);
  frame = null;
  cleanup?.();
  cleanup = null;
  pointer.hidden = true;
  play.textContent = "▶";
  play.setAttribute("aria-label", "Replay effect");
}

function show(index) {
  stop();
  scene = (index + scenes.length) % scenes.length;
  const [name, selector, duration] = scenes[scene];
  label.textContent = (scene + 1) + " / " + scenes.length + "   " + name;
  const target = query(selector);
  const position = target.getBoundingClientRect();
  const top = scene === 0 ? 0 : Math.max(0, scrollY + position.top - Math.max(28, (innerHeight - position.height - 70) / 2));
  if (reduced.matches) {
    scrollTo({ top, behavior: "instant" });
    return;
  }
  play.textContent = "Ⅱ";
  play.setAttribute("aria-label", "Pause tour");
  const start = performance.now();
  const initialY = scrollY;
  const scrollTime = Math.min(750, Math.abs(top - initialY) * 1.4);
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  let entered = false;
  function animate(now) {
    const elapsed = now - start;
    if (elapsed < scrollTime) {
      scrollTo({ top: initialY + (top - initialY) * ease(elapsed / scrollTime), behavior: "instant" });
    } else {
      const t = Math.min(1, (elapsed - scrollTime) / duration);
      if (!entered) {
        scrollTo({ top, behavior: "instant" });
        entered = true;
        if (scene === 0 && start > 1500) {
          query("h1").animate([
            { opacity: 0, filter: "blur(8px)", transform: "translateY(12px)" },
            { opacity: 1, filter: "blur(0px)", transform: "none" }
          ], { duration: 640, easing: "ease-out" });
        }
        if (scene === 2) {
          const selected = query(".coverage :checked");
          cleanup = () => { if (!selected.checked) selected.click(); };
        }
      }
      if ((scene === 0 || scene === 1) && t > 0.18 && t < 0.89) {
        const card = scene === 1;
        const el = card ? target : query(".motion-dock > div");
        if (el) {
          const r = el.getBoundingClientRect();
          const progress = (t - 0.18) / 0.71;
          const clientX = r.left + r.width * (0.15 + 0.7 * ease(progress));
          const clientY = r.top + r.height * (0.5 + (card ? 0.32 * Math.sin(progress * Math.PI * 2) : 0));
          const coords = { clientX, clientY, bubbles: true };
          if (!cleanup) {
            el.dispatchEvent(new MouseEvent("mouseover", coords));
            el.classList.add("tour-hover");
            cleanup = () => {
              el.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
              el.dispatchEvent(new PointerEvent("pointerleave"));
              el.classList.remove("tour-hover");
            };
          }
          el.dispatchEvent(new MouseEvent("mousemove", coords));
          if (card) el.dispatchEvent(new PointerEvent("pointermove", coords));
          pointer.hidden = false;
          pointer.style.transform = "translate(" + clientX + "px," + clientY + "px)";
        }
      } else if (scene < 2 && cleanup) {
        cleanup();
        cleanup = null;
        pointer.hidden = true;
      }
      if (scene === 2 && t > 0.08) {
        const input = query(t < 0.48 ? ".coverage [value=before]" : ".coverage [value=after]");
        if (!input.checked) input.click();
      }
      if (scene === 4) {
        const distance = Math.min(query(".timeline").clientHeight * 0.65, innerHeight * 1.45);
        scrollTo({ top: top + distance * ease(Math.min(1, t * 1.12)), behavior: "instant" });
      }
      if (t >= 1) {
        if (scene < scenes.length - 1) show(scene + 1);
        else { stop(); play.setAttribute("aria-label", "Replay tour"); }
        return;
      }
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}
prev.onclick = () => show(scene - 1);
next.onclick = () => show(scene + 1);
play.onclick = () => frame ? stop() : show(play.getAttribute("aria-label") === "Replay tour" ? 0 : scene);
addEventListener("wheel", stop, { passive: true });
addEventListener("pointerdown", event => { if (!bar.contains(event.target)) stop(); });
addEventListener("keydown", event => { if (!bar.contains(event.target) || event.key === "Escape") stop(); });
reduced.addEventListener("change", stop);
if (location.hash === "#ready") {
  stop();
  play.setAttribute("aria-label", "Play tour");
  label.textContent = "Play motion tour";
} else {
  show(0);
}
