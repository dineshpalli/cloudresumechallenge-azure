function setupGroupToggle(headingSelector, groupId, noun) {
  const heading = document.querySelector(headingSelector);
  const group = document.getElementById(groupId);
  if (!heading || !group) return;
  const entries = Array.from(group.querySelectorAll("details"));
  if (!entries.length) return;

  const label = heading.textContent.trim();
  const button = document.createElement("button");
  button.type = "button";
  button.className = "group-toggle";
  button.textContent = label;
  button.setAttribute("aria-controls", groupId);

  const allOpen = () => entries.every((entry) => entry.open);
  function syncButton() {
    const expanded = allOpen();
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-label", `${label}: ${expanded ? "collapse" : "expand"} all ${noun}`);
  }

  button.addEventListener("click", () => {
    const expand = !allOpen();
    entries.forEach((entry) => {
      entry.open = expand;
    });
    syncButton();
  });
  entries.forEach((entry) => entry.addEventListener("toggle", syncButton));
  // Follow the Radix accordion keyboard pattern while keeping native disclosures.
  const summaries = entries.map((entry) => entry.querySelector("summary"));
  group.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    const index = summaries.indexOf(event.target);
    if (index < 0) return;
    const count = summaries.length;
    const next = {
      ArrowDown: (index + 1) % count,
      ArrowUp: (index + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    summaries[next].focus();
  });
  syncButton();
  heading.replaceChildren(button);
}

setupGroupToggle("#journey > h2", "career-timeline", "roles");
setupGroupToggle("#education > h3", "degree-list", "degrees");

(function setupPitch() {
  const track = document.querySelector(".pitch-build .pitch-track");
  if (!track || !window.matchMedia || !window.IntersectionObserver) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Speed up the typing cycle while keeping the original cursor cadence.
  const baseInterval = 1000 / 9;
  const interval = baseInterval / 2;
  const hold = 6;
  const lead = 4;

  const phrases = Array.from(track.children, (span) => span.textContent);
  const overlay = document.createElement("span");
  const typed = document.createElement("span");
  const rest = document.createElement("span");
  overlay.className = "pitch-type";
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.setProperty("--blink", 2 * baseInterval + "ms");
  overlay.append(typed, rest);

  let phrase = 0;
  let cursor = 0;
  let wait = lead;
  function render() {
    const text = phrases[phrase];
    typed.textContent = text.slice(0, cursor);
    rest.textContent = text.slice(cursor);
  }
  function tick() {
    if (--wait > 0) return;
    if (cursor === phrases[phrase].length) {
      phrase = (phrase + 1) % phrases.length;
      cursor = 0;
      wait = lead;
    } else {
      cursor++;
      wait = cursor === phrases[phrase].length ? hold : 1;
    }
    render();
  }
  render();

  let visible = true;
  let timer;
  function sync() {
    clearInterval(timer);
    if (reduced.matches) {
      overlay.remove();
      return;
    }
    if (!overlay.isConnected) track.append(overlay);
    if (visible && !document.hidden) timer = setInterval(tick, interval);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(track);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  sync();
})();

(function () {
  var c = document.getElementById("data-canvas");
  if (!c) return;
  var ctx = c.getContext("2d");
  if (!ctx) return;
  var hero = c.closest(".hero") || c.parentElement;
  const controls = hero.querySelector(".art-controls");
  var dpr,
    W,
    H,
    N,
    mode = controls.querySelector("input:checked").value,
    angle = 0,
    morphT = 1;
  const pointer = { x: 0, y: 0, active: false, influence: 0 };
  let impacts = null;
  var motion = matchMedia("(prefers-reduced-motion:reduce)"),
    rm = motion.matches;
  pointer.influence = 0;
  motion.addEventListener("change", function () {
    rm = motion.matches;
    if (rm) {
      impacts = null;
      snap();
    }
    start();
  });
  var inView = true,
    vis = true,
    painted = false,
    raf = 0;
  var PI = Math.PI,
    TAU = PI * 2,
    sin = Math.sin,
    cos = Math.cos,
    floor = Math.floor;
  // Each dot retains its current, target and starting position through a morph.
  var px, py, pz, tx, ty, tz, ox, oy, oz, colors, prd, sortBuf, idxs;
  function seededRandom(i) {
    var x = sin(i * 127.1 + 311.7) * 43758.5453;
    return x - floor(x);
  }
  function alloc(n) {
    N = n;
    px = new Float32Array(N);
    py = new Float32Array(N);
    pz = new Float32Array(N);
    tx = new Float32Array(N);
    ty = new Float32Array(N);
    tz = new Float32Array(N);
    ox = new Float32Array(N);
    oy = new Float32Array(N);
    oz = new Float32Array(N);
    colors = new Array(N);
    prd = new Float32Array(N);
    sortBuf = new Float32Array(N * 4);
    idxs = new Array(N);
    for (var i = 0; i < N; i++) idxs[i] = i;
  }
  function generateRing() {
    var R = 0.52,
      r = 0.17,
      nS = N === 5832 ? 54 : 13,
      pPS = N / nS;
    for (var i = 0; i < N; i++) {
      var s = i % nS,
        t = ((i / nS) | 0) / pPS,
        v = t * TAU,
        u = (s * TAU) / nS + v * 3,
        h1 = seededRandom(i),
        h2 = seededRandom(i + N),
        h3 = seededRandom(i + N * 2);
      u += 0.1 * (h3 - 0.5);
      v += 0.025 * (h2 - 0.5);
      var rr = r * (1 + 0.23 * sin(v * 3 + u * 2) + 0.07 * sin(v * 7 + u)),
        cr2 = R + rr * cos(u) + 0.012 * (h1 - 0.5);
      tx[i] = cr2 * cos(v);
      ty[i] = cr2 * sin(v);
      tz[i] = rr * sin(u) + 0.085 * sin(v * 3) + 0.008 * (h1 - 0.5);
      if (h1 > 0.95) {
        var sc = 1 + h2 * 0.24;
        tx[i] *= sc;
        ty[i] *= sc;
        tz[i] *= sc;
      }
    }
  }
  function generateGrid() {
    var s = Math.round(Math.pow(N, 1 / 3)),
      sp = 0.7 / (s - 1);
    for (var i = 0; i < N; i++) {
      var ix = i % s,
        iy = ((i / s) | 0) % s,
        iz = (i / (s * s)) | 0;
      tx[i] = (ix - (s - 1) / 2) * sp;
      ty[i] = (iy - (s - 1) / 2) * sp;
      tz[i] = (iz - (s - 1) / 2) * sp;
    }
  }
  function generateWave() {
    var cols = N === 5832 ? 81 : 47,
      rows = Math.ceil(N / cols),
      sx = 1.0 / (cols - 1),
      sz = 0.7 / Math.max(rows - 1, 1);
    for (var i = 0; i < N; i++) {
      var ix = i % cols,
        iz = (i / cols) | 0,
        x = (ix - (cols - 1) / 2) * sx,
        z = (iz - (rows - 1) / 2) * sz;
      tx[i] = x;
      tz[i] = z;
      ty[i] = 0.1 * sin(x * 9 + z * 3) + 0.05 * cos(x * 4 - z * 8) + 0.03 * sin(z * 14);
    }
  }
  function snap() {
    for (var i = 0; i < N; i++) {
      px[i] = tx[i];
      py[i] = ty[i];
      pz[i] = tz[i];
    }
    morphT = 1;
  }
  function setTarget(m) {
    for (var i = 0; i < N; i++) {
      ox[i] = px[i];
      oy[i] = py[i];
      oz[i] = pz[i];
    }
    if (m === "noise") generateRing();
    else if (m === "structure") generateGrid();
    else generateWave();
    if (rm) {
      snap();
    } else morphT = 0;
  }
  function setColors(m) {
    const cyan = "#38b9f5", mint = "#7bfbe0", periwinkle = "#a0afff";
    for (var i = 0; i < N; i++) {
      var v = seededRandom(i),
        v2 = seededRandom(i + N);
      if (m === "noise") {
        colors[i] = v < 0.45 ? cyan : v < 0.85 ? mint : periwinkle;
        prd[i] = 1.1 + v2 * 0.5;
      } else if (m === "structure") {
        colors[i] = v < 0.6 ? periwinkle : v < 0.92 ? cyan : mint;
        prd[i] = 1.2 + v2 * 0.4;
      } else {
        colors[i] = v < 0.7 ? mint : v < 0.93 ? cyan : periwinkle;
        prd[i] = 1.1 + v2 * 0.5;
      }
    }
  }
  function resize() {
    impacts = null;
    pointer.active = false;
    pointer.influence = 0;
    var r = c.parentElement.getBoundingClientRect();
    W = r.width;
    H = r.height || W / 1.24;
    dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = W * dpr;
    c.height = H * dpr;
    var nn = W < 420 ? 2197 : 5832;
    if (nn !== N) {
      alloc(nn);
      setColors(mode);
      setTarget(mode);
      snap();
    }
  }
  // Keep the spring offsets in screen pixels, independent of the rotating 3D targets.
  // Index the last painted positions only while confetti crosses the canvas.
  const cell = 32;
  function makeImpacts() {
    return {
      x: new Float32Array(N), y: new Float32Array(N),
      vx: new Float32Array(N), vy: new Float32Array(N),
      flowX: new Float32Array(N), flowY: new Float32Array(N),
      bins: new Map(), remaining: 0
    };
  }
  c.addEventListener("confetti-frame", ({ detail: { particles, t } }) => {
    if (rm || !vis || !painted) return;
    const rect = c.getBoundingClientRect();
    const stride = Math.ceil(W / cell);
    for (const p of particles) {
      if (t >= p.life || p.y <= p.prevY) continue;
      const ax = p.prevX - rect.left, ay = p.prevY - rect.top;
      const bx = p.x - rect.left, by = p.y - rect.top;
      const radius = p.size * 2.4;
      const left = Math.max(0, Math.min(ax, bx) - radius);
      const right = Math.min(W, Math.max(ax, bx) + radius);
      const top = Math.max(0, ay - radius), bottom = Math.min(H, by + radius);
      if (left >= right || top >= bottom) continue;
      if (!impacts) impacts = makeImpacts();
      const { bins, vx, vy, flowX, flowY } = impacts;
      if (!bins.size) {
        for (let i = 0; i < N; i++) {
          const x = sortBuf[i * 4], y = sortBuf[i * 4 + 1];
          if (x < 0 || x >= W || y < 0 || y >= H) continue;
          const key = floor(y / cell) * stride + floor(x / cell);
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push(i);
        }
      }
      // Swept collisions catch fast pieces even between two frames.
      const dx = bx - ax, dy = by - ay;
      const length2 = dx * dx + dy * dy, length = Math.sqrt(length2);
      let mass = 0, currentX = 0, currentY = 0;
      for (let row = floor(top / cell); row < Math.ceil(bottom / cell); row++) {
        for (let col = floor(left / cell); col < Math.ceil(right / cell); col++) {
          const nearby = bins.get(row * stride + col);
          if (!nearby) continue;
          for (const i of nearby) {
            const x = sortBuf[i * 4] - ax, y = sortBuf[i * 4 + 1] - ay;
            const along = Math.max(0, Math.min(1, (x * dx + y * dy) / length2));
            const rx = x - dx * along, ry = y - dy * along;
            const distance2 = rx * rx + ry * ry;
            if (distance2 >= radius * radius) continue;
            const distance = Math.sqrt(distance2);
            const contact = (1 - distance / radius) ** 2;
            // Return the local current to the paper. More dots on one side
            // steer it toward a gap, while the dots still take the impact.
            mass += contact;
            currentX += contact * (flowX[i] - 140 * rx / radius);
            currentY += contact * flowY[i];
            const weight = contact * Math.min(length, 28);
            const push = 18 / Math.max(distance, 1);
            vx[i] += weight * (rx * push + 8 * dx / length);
            vy[i] += weight * (ry * push + 10 * dy / length);
            impacts.remaining = 1.3;
          }
        }
      }
      if (mass > 0) {
        // Account for dot count and projection size on small screens.
        const reference = radius * radius * N / (W * H);
        p.density = 1 - Math.exp(-mass / reference);
        p.currentX = currentX / mass;
        p.currentY = currentY / mass;
      }
    }
  });

  function stepImpacts(dt) {
    const { x, y, vx, vy, bins } = impacts;
    bins.clear();
    impacts.remaining -= dt;
    if (impacts.remaining <= 0) {
      impacts = null;
      return;
    }
    // A stiff grid, loose ring and more buoyant wave. Exact damped spring
    // integration keeps the rebound consistent across different frame rates.
    const drag = mode === "structure" ? 9 : mode === "noise" ? 6.5 : 5;
    const frequency = mode === "structure" ? 19 : mode === "noise" ? 12 : 15;
    const decay = Math.exp(-drag * dt);
    const a = decay * cos(frequency * dt), b = decay * sin(frequency * dt) / frequency;
    const k = drag * drag + frequency * frequency;
    for (let i = 0; i < N; i++) {
      const speed2 = vx[i] * vx[i] + vy[i] * vy[i];
      const limit = speed2 > 600 * 600 ? 600 / Math.sqrt(speed2) : 1;
      const u = vx[i] * limit, v = vy[i] * limit;
      vx[i] = (a - drag * b) * u - k * b * x[i];
      vy[i] = (a - drag * b) * v - k * b * y[i];
      x[i] = (a + drag * b) * x[i] + b * u;
      y[i] = (a + drag * b) * y[i] + b * v;
    }
  }
  function draw(elapsed = 0) {
    if (impacts) stepImpacts(elapsed / 1000);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (morphT < 1) {
      morphT = Math.min(1, morphT + elapsed / 680);
      var t = morphT * morphT * (3 - 2 * morphT);
      for (var i = 0; i < N; i++) {
        px[i] = ox[i] + (tx[i] - ox[i]) * t;
        py[i] = oy[i] + (ty[i] - oy[i]) * t;
        pz[i] = oz[i] + (tz[i] - oz[i]) * t;
      }
      if (morphT >= 1) snap();
    }
    const target = pointer.active && !rm ? 1 : 0;
    pointer.influence += (target - pointer.influence) * (1 - Math.exp(-elapsed / 115));
    const radius = Math.min(90, W * 0.23);
    const mx = ((pointer.x / W) * 2 - 1) * pointer.influence;
    const my = ((pointer.y / H) * 2 - 1) * pointer.influence;
    var ta = 0.32 + 0.36 * sin(angle),
      coTA = cos(ta),
      siTA = sin(ta),
      tX = 0.65 + 0.12 * sin(angle * 1.6) + my * 0.14,
      tZ = -0.36 + mx * 0.14,
      coTX = cos(tX),
      siTX = sin(tX),
      coTZ = cos(tZ),
      siTZ = sin(tZ),
      sc = Math.min(W * 0.57, H * 0.67),
      pD = 2.8,
      cx2 = W / 2,
      cy2 = H / 2;
    for (var i = 0; i < N; i++) {
      var x = px[i],
        y = py[i],
        z = pz[i],
        x1 = x * coTA + z * siTA,
        y1 = y,
        z1 = -x * siTA + z * coTA,
        x2 = x1,
        y2 = y1 * coTX - z1 * siTX,
        z2 = y1 * siTX + z1 * coTX,
        x3 = x2 * coTZ - y2 * siTZ,
        y3 = x2 * siTZ + y2 * coTZ,
        z3 = z2,
        ps = pD / (pD - z3),
        o = i * 4;
      if (impacts) {
        impacts.flowX[i] = sortBuf[o];
        impacts.flowY[i] = sortBuf[o + 1];
      }
      sortBuf[o] = x3 * ps * sc + cx2;
      sortBuf[o + 1] = y3 * ps * sc + cy2;
      sortBuf[o + 2] = z3;
      sortBuf[o + 3] = ps;
    }
    idxs.sort(function (a, b) {
      return sortBuf[a * 4 + 2] - sortBuf[b * 4 + 2];
    });
    for (var j = 0; j < N; j++) {
      var i = idxs[j],
        o = i * 4,
        d = (sortBuf[o + 2] + 0.6) / 1.2;
      if (d < 0) d = 0;
      if (d > 1) d = 1;
      var al = 0.3 + d * 0.7,
        r2 = prd[i] * sortBuf[o + 3] * Math.max(0.65, Math.min(W / 680, 1.4));
      // Displace projected dots locally, leaving their 3D morph targets intact.
      let sx = sortBuf[o],
        sy = sortBuf[o + 1];
      if (pointer.influence > 0.001) {
        const dx = sx - pointer.x,
          dy = sy - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < radius * radius) {
          const distance = Math.sqrt(d2) || 1;
          const falloff = 1 - distance / radius;
          const push = falloff * falloff * radius * 0.38 * pointer.influence;
          sx += (dx / distance) * push;
          sy += (dy / distance) * push;
          al = Math.min(1, al + falloff * 0.35 * pointer.influence);
        }
      }
      if (impacts) {
        sx += impacts.x[i];
        sy += impacts.y[i];
        // Measure the actual projected motion, including rotation and recoil.
        // Bound it so a rapid switch between patterns can't fling the paper.
        const rate = elapsed ? 1000 / elapsed : 0;
        impacts.flowX[i] = Math.max(-100, Math.min(100, (sx - impacts.flowX[i]) * rate));
        impacts.flowY[i] = Math.max(-70, Math.min(70, (sy - impacts.flowY[i]) * rate));
        al = Math.min(1, al + (Math.abs(impacts.x[i]) + Math.abs(impacts.y[i])) * 0.035);
      }
      sortBuf[o] = sx;
      sortBuf[o + 1] = sy;
      ctx.globalAlpha = al;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(sx, sy, r2, 0, TAU);
      ctx.fill();
    }
    if (!painted) {
      painted = true;
      if (hero) hero.classList.add("js-art-ready");
    }
  }
  var lastFrame = 0;
  function loop(now) {
    if (!vis) {
      raf = 0;
      return;
    }
    // Limit canvas work on high-refresh screens and avoid jumps after a hidden tab.
    var elapsed = Math.min(now - lastFrame, 50);
    if (elapsed >= 1000 / 42 || rm) {
      lastFrame = now;
      if (!rm) angle += elapsed * 0.00054;
      draw(elapsed);
    }
    if (rm) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (raf) return;
    if (!vis) return;
    if (rm) {
      draw();
    } else raf = requestAnimationFrame(loop);
  }
  controls.addEventListener("change", (event) => {
    mode = event.target.value;
    setColors(mode);
    setTarget(mode);
    start();
  });
  c.addEventListener("pointermove", function (e) {
    if (rm || e.pointerType === "touch") return;
    var r = c.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.active = true;
  });
  function releasePointer() {
    pointer.active = false;
  }
  c.addEventListener("pointerleave", releasePointer);
  c.addEventListener("pointercancel", releasePointer);
  window.addEventListener("blur", releasePointer);
  new IntersectionObserver(function (e) {
    inView = e[0].isIntersecting;
    vis = inView && !document.hidden;
    if (!vis) impacts = null;
    if (vis) start();
  }).observe(c);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      vis = false;
      impacts = null;
    } else {
      vis = inView;
      start();
    }
  });
  new ResizeObserver(function () {
    resize();
    if (painted) draw();
  }).observe(c.parentElement);
  resize();
  start();
})();
