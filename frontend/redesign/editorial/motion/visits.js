// Local design preview only. No storage, analytics or requests to the old API.
const gravity = 620;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dots = document.getElementById("data-canvas");
const counter = document.createElement("button");
counter.className = "visit-count";
counter.type = "button";
counter.setAttribute("aria-label", "1,083 visits. Celebrate with confetti");
counter.innerHTML = `
  <span class="visit-light"></span>
  <span class="visit-total">1,08<span class="visit-reel"><span>2<br>3</span></span></span>
  visits`;
document.querySelector(".byline").append(counter);

const reveal = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  counter.classList.add("counted");
  reveal.disconnect();
}, { threshold: 0.8 });
reveal.observe(counter);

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

  const air = Math.exp(-1.6 * dt);
  const fall = gravity * (1 - 0.5 * grip);
  const flutter = p.clock * 9 + p.phase;
  p.clock += dt * (1 - 0.8 * grip);
  p.x += p.vx * (1 - air) / 1.6 + 9 * (Math.sin(p.clock * 9 + p.phase) - Math.sin(flutter));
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
    vx: random(-Math.min(900, x * 1.55), (width - x) * 1.5),
    vy: -random(-245, Math.sqrt(2 * gravity * Math.max(0, y - 10))),
    density: 0, currentX: 0, currentY: 0, contactTime: 0, clock: 0,
    spin: random(-10, 10),
    phase: random(0, Math.PI * 2),
    size: random(5, 10),
    color: colors[i % colors.length],
    glint: i % 8 === 0,
    life: random(1.35, 1.8)
  }));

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
