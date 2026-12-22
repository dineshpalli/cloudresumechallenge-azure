const gravity = 620;
const airDrag = 1.6;
const fanSpeed = 900;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dots = document.getElementById("data-canvas");
const counter = document.createElement("button");
counter.className = "visit-count";
counter.type = "button";
counter.setAttribute("aria-label", "Celebrate with confetti");
counter.innerHTML = `
  <span class="visit-light"></span>
  <span class="visit-total">…</span>
  <span class="visit-label">visits</span>`;
document.querySelector(".byline").append(counter);

const total = counter.querySelector(".visit-total");
export function showCount(count, incremented) {
  const current = count.toLocaleString("en-US");
  counter.setAttribute("aria-label", current + " visits. Celebrate with confetti");
  total.textContent = current;
  if (!incremented || reduced.matches) return;

  // Roll only the changed suffix, including carries such as 1,099 → 1,100.
  const previous = (count - 1).toLocaleString("en-US");
  let start = 0;
  while (previous[start] === current[start]) start++;
  const reel = document.createElement("span");
  reel.className = "visit-reel";
  const digits = document.createElement("span");
  digits.append(previous.slice(start), document.createElement("br"), current.slice(start));
  reel.append(digits);
  total.replaceChildren(current.slice(0, start), reel);
  requestAnimationFrame(() => requestAnimationFrame(() => counter.classList.add("counted")));
}

export async function registerVisit() {
  const key = "portfolio-visit";
  let counted = false;
  try { counted = sessionStorage.getItem(key) === "1"; } catch { /* Storage is optional. */ }
  try {
    const response = await fetch("/api/visits", {
      method: counted ? "GET" : "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const limited = response.status === 429;
    if (!response.ok && !limited) throw new Error("Counter unavailable");
    const { count } = await response.json();
    if (!Number.isSafeInteger(count) || count < 1) throw new Error("Invalid count");
    try { sessionStorage.setItem(key, "1"); } catch { /* Count page loads if storage is blocked. */ }
    showCount(count, !counted && !limited);
  } catch {
    // Keep the confetti button usable without displaying a made-up total.
    counter.setAttribute("aria-label", "Celebrate with confetti");
    total.textContent = "Celebrate";
    counter.querySelector(".visit-label")?.remove();
  }
}

let active = 0;
counter.addEventListener("click", () => {
  if (reduced.matches) {
    counter.animate([{ color: "#79efda" }, { color: "#f4faff" }], 600);
  } else if (active < 3) {
    burst(counter);
  }
});

// A dense patch catches the paper, then its grip relaxes as the piece slips
// through. Integrate velocity so leaving a patch never snaps it back on course.
function advance(p, dt) {
  const grip = p.density * Math.exp(-2.2 * p.contactTime);
  const drag = 1 - Math.exp(-16 * grip * dt);
  p.vx += (p.currentX - p.vx) * drag;
  p.vy += (p.currentY - p.vy) * drag;
  p.contactTime += p.density * dt;
  // Give caught pieces time to emerge, including the final fade.
  p.life = Math.min(3.2, p.life + 0.85 * p.density * dt);
  p.prevX = p.x;
  p.prevY = p.y;

  const air = Math.exp(-airDrag * dt);
  const fall = gravity * (1 - 0.5 * grip);
  const flutter = p.clock * 9 + p.phase;
  p.clock += dt * (1 - 0.8 * grip);
  p.x += p.vx * (1 - air) / airDrag + 9 * (Math.sin(p.clock * 9 + p.phase) - Math.sin(flutter));
  p.y += (p.vy + fall * dt / 2) * dt;
  p.vx *= air;
  p.vy += fall * dt;
  p.density = 0;
}

function burst(button) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  active++;
  let width, height, scale;
  function fitCanvas() {
    width = innerWidth;
    height = innerHeight;
    scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
  }
  fitCanvas();
  canvas.className = "visit-confetti";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const colors = ["#79efda", "#10b6ae", "#1a7ec1", "#83dfff", "#f4faff", "#818cf8", "#005f68"];
  const random = (a, b) => a + Math.random() * (b - a);
  // Fan inwards from the top right so the burst stays on screen.
  const particles = Array.from({ length: 84 }, (_, i) => ({
    x, y,
    vx: random(-Math.min(fanSpeed, x * 1.55), (width - x) * 1.5),
    vy: -random(-245, Math.sqrt(2 * gravity * Math.max(0, y - 10))),
    density: 0, currentX: 0, currentY: 0, contactTime: 0, clock: 0,
    spin: random(-10, 10),
    phase: random(0, Math.PI * 2),
    size: random(5, 10),
    color: colors[i % colors.length],
    glint: i % 8 === 0,
    life: random(1.35, 1.8)
  }));

  // The normal fan can travel at most fanSpeed / airDrag horizontally.
  // As the gap grows, aim more of the burst, keeping some loose scatter.
  const field = dots?.getBoundingClientRect();
  if (field?.width && field.height) {
    const gap = field.left + field.width / 2 - x;
    const drop = field.top + field.height / 2 - y;
    const reach = fanSpeed / airDrag;
    const share = Math.min(0.7, (Math.abs(gap) / reach - 0.55) * 2);
    if (share > 0 && drop > 0 && y + drop < height) {
      const spread = Math.min(field.width, field.height) * 0.35;
      for (const p of particles) {
        if (Math.random() >= share) continue;
        // Solve for the downward crossing, then invert horizontal air drag.
        // After launch, the same flutter and dot currents take over as usual.
        const time = (Math.sqrt(p.vy ** 2 + 2 * gravity * drop) - p.vy) / gravity;
        p.vx = (gap + random(-spread, spread)) * airDrag / (1 - Math.exp(-airDrag * time));
      }
    }
  }

  const start = performance.now();
  let last = 0;
  function draw(now) {
    const t = Math.max(0, (now - start) / 1000);
    if (reduced.matches || particles.every(p => t >= p.life)) {
      canvas.remove();
      active--;
      return;
    }
    // Keep the drawing and dot collisions in the same CSS pixels after rotation.
    if (width !== innerWidth || height !== innerHeight || scale !== Math.min(devicePixelRatio, 2)) {
      const ratio = innerWidth / width;
      fitCanvas();
      for (const p of particles) p.x *= ratio;
    }
    const dt = Math.min(0.05, t - last);
    last = t;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      if (t >= p.life) continue;
      advance(p, dt);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin * p.clock + p.phase);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(1, (p.life - t) * 2.5);
      if (p.glint) {
        const r = p.size * (0.8 + 0.24 * Math.sin(t * 16 + p.phase));
        ctx.beginPath();
        ctx.moveTo(0, -r);
        for (let side = 0; side < 4; side++) {
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.fill();
      } else {
        ctx.scale(1, Math.cos(p.clock * 11 + p.phase));
        ctx.fillRect(-p.size / 2, -2, p.size, 4);
      }
      ctx.restore();
    }
    // Sample the dot field along the travel segment for the next step.
    dots?.dispatchEvent(new CustomEvent("confetti-frame", { detail: { particles, t } }));
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
