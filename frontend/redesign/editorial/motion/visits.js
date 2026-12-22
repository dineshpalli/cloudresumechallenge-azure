// Local design preview only. No storage, analytics or requests to the old API.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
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

function burst(button) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  active++;
  const scale = Math.min(devicePixelRatio, 2);
  const width = innerWidth, height = innerHeight;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.className = "visit-confetti";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  ctx.scale(scale, scale);

  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const colors = ["#79efda", "#10b6ae", "#1a7ec1", "#83dfff", "#f4faff", "#818cf8", "#005f68"];
  const random = (a, b) => a + Math.random() * (b - a);
  // Fan inwards from the top right so the burst stays on screen.
  const gravity = 620;
  const particles = Array.from({ length: 84 }, (_, i) => ({
    speed: random(-Math.min(900, x * 1.55), (width - x) * 1.5),
    lift: random(-245, Math.sqrt(2 * gravity * Math.max(0, y - 10))),
    spin: random(-10, 10),
    phase: random(0, Math.PI * 2),
    size: random(5, 10),
    color: colors[i % colors.length],
    glint: i % 8 === 0,
    life: random(1.35, 1.8)
  }));

  const start = performance.now();
  function draw(now) {
    const t = (now - start) / 1000;
    if (t >= 1.8 || reduced.matches) {
      canvas.remove();
      active--;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      if (t >= p.life) continue;
      const dx = p.speed * (1 - Math.exp(-1.6 * t)) / 1.6;
      const dy = -p.lift * t + gravity * t * t / 2;
      ctx.save();
      ctx.translate(x + dx + 9 * Math.sin(t * 9 + p.phase), y + dy);
      ctx.rotate(p.spin * t + p.phase);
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
        ctx.scale(1, Math.cos(t * 11 + p.phase));
        ctx.fillRect(-p.size / 2, -2, p.size, 4);
      }
      ctx.restore();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
