(function () {
  'use strict';

  var canvas = document.getElementById('data-canvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var INK = '#141715';
  var SECONDARY = '#F4F5EF';
  var ORANGE_DIM = 'rgba(255,91,53,0.35)';

  var figure = document.getElementById('data-study');
  var buttons = document.querySelectorAll('[data-shape]');

  var currentShape = 'noise';
  var mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reducedMotion = mqRM.matches;
  var docHidden = document.hidden;
  var offscreen = false;
  var animId = null;
  var pointerX = 0, pointerY = 0, pointerActive = false;
  var BASE_PITCH = -0.6;
  var camX = BASE_PITCH, camY = 0, tgtCamX = BASE_PITCH, tgtCamY = 0;
  var w = 600, h = 520;
  var dpr = 1;
  var time = 0;
  var lastTs = 0;
  var firstDrawDone = false;

  var isMobile = window.innerWidth < 600;
  var SIDE = isMobile ? 7 : 9;
  var N = SIDE * SIDE * SIDE;

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rng = mulberry32(314159);

  var pts = new Array(N);
  for (var i = 0; i < N; i++) {
    var clusterIdx = (i * 7) % N;
    var isCreamy = clusterIdx % 5 === 0;
    pts[i] = {
      x: 0, y: 0, z: 0,
      tx: 0, ty: 0, tz: 0,
      sx: 0, sy: 0, sc: 1, dp: 0,
      col: isCreamy ? SECONDARY : INK,
      s1: rng(), s2: rng(), s3: rng()
    };
  }

  var R_MAJOR = isMobile ? 110 : 140;
  var R_TUBE = isMobile ? 35 : 45;

  function genNoise() {
    for (var i = 0; i < N; i++) {
      var t = (i / N) * Math.PI * 2;
      var phi = t * 3;
      var theta = t * 2;
      var jitter = pts[i].s1 * 0.8 + 0.6;
      var tubeR = R_TUBE * jitter;
      var tubePhi = phi + pts[i].s2 * Math.PI * 2;
      var cx = (R_MAJOR + tubeR * Math.cos(tubePhi)) * Math.cos(theta);
      var cz = (R_MAJOR + tubeR * Math.cos(tubePhi)) * Math.sin(theta);
      var cy = tubeR * Math.sin(tubePhi);
      cx += (pts[i].s3 - 0.5) * 20;
      cy += (pts[i].s1 - 0.5) * 20;
      pts[i].tx = cx;
      pts[i].ty = cy * 0.7;
      pts[i].tz = cz;
    }
  }

  function genStructure() {
    var spacing = isMobile ? 32 : 28;
    var off = (SIDE - 1) * spacing * 0.5;
    for (var i = 0; i < N; i++) {
      var ix = i % SIDE;
      var iy = (i / SIDE | 0) % SIDE;
      var iz = (i / (SIDE * SIDE)) | 0;
      pts[i].tx = ix * spacing - off;
      pts[i].ty = (iy * spacing - off) * 0.65;
      pts[i].tz = iz * spacing - off;
    }
  }

  function genSignal() {
    var cols = Math.ceil(Math.sqrt(N * 1.4));
    var rows = Math.ceil(N / cols);
    var spX = 300 / cols, spZ = 260 / rows;
    for (var i = 0; i < N; i++) {
      var c = i % cols, r = (i / cols) | 0;
      var x = (c - cols * 0.5) * spX;
      var z = (r - rows * 0.5) * spZ;
      var y = Math.sin(x * 0.035 + pts[i].s1) * 50
            + Math.cos(z * 0.04) * 35
            + Math.sin((x + z) * 0.02) * 20;
      pts[i].tx = x;
      pts[i].ty = y * 0.6;
      pts[i].tz = z;
    }
  }

  function setShape(shape) {
    currentShape = shape;
    if (shape === 'noise') genNoise();
    else if (shape === 'structure') genStructure();
    else genSignal();
    if (reducedMotion) snapPositions();
  }

  function snapPositions() {
    for (var i = 0; i < N; i++) {
      pts[i].x = pts[i].tx;
      pts[i].y = pts[i].ty;
      pts[i].z = pts[i].tz;
    }
  }

  function rotateY(x, z, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - z * s, z: x * s + z * c };
  }

  function projectAll() {
    var ay = camY + (reducedMotion ? 0 : time * 0.15);
    var ax = camX;
    var cosAx = Math.cos(ax), sinAx = Math.sin(ax);
    var cosAy = Math.cos(ay), sinAy = Math.sin(ay);
    var persp = 600;
    var referenceWidth = isMobile ? 380 : 500;
    var sceneScale = Math.min(w / referenceWidth, h / (referenceWidth * 520 / 600));
    for (var i = 0; i < N; i++) {
      var p = pts[i];
      var x1 = p.x * cosAy - p.z * sinAy;
      var z1 = p.x * sinAy + p.z * cosAy;
      var y1 = p.y * cosAx - z1 * sinAx;
      var z2 = p.y * sinAx + z1 * cosAx;
      var sc = persp / (persp + z2);
      p.sx = w * 0.5 + x1 * sc * sceneScale;
      p.sy = h * 0.5 + y1 * sc * sceneScale;
      p.sc = sc;
      p.dp = z2;
    }

    var cx = w * 0.5, cy = h * 0.5;
    var maxDx = 0, maxDy = 0;
    var rAllow = 5;
    for (var fi = 0; fi < N; fi++) {
      var dx = Math.abs(pts[fi].sx - cx) + rAllow;
      var dy = Math.abs(pts[fi].sy - cy) + rAllow;
      if (dx > maxDx) maxDx = dx;
      if (dy > maxDy) maxDy = dy;
    }
    var edgePadding = Math.min(20, w * 0.06, h * 0.06);
    var fitX = maxDx > 0 ? (cx - edgePadding) / maxDx : 1;
    var fitY = maxDy > 0 ? (cy - edgePadding) / maxDy : 1;
    var fit = Math.min(1, fitX, fitY);
    if (fit < 1) {
      for (var gi = 0; gi < N; gi++) {
        pts[gi].sx = cx + (pts[gi].sx - cx) * fit;
        pts[gi].sy = cy + (pts[gi].sy - cy) * fit;
      }
    }
  }

  var sortIdx = [];
  for (var si = 0; si < N; si++) sortIdx[si] = si;

  function draw(ts) {
    if (!ts) ts = performance.now();
    var dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;

    if (!reducedMotion) time += dt;

    var lf = reducedMotion ? 1 : Math.min(1, dt * 5);
    for (var i = 0; i < N; i++) {
      pts[i].x += (pts[i].tx - pts[i].x) * lf;
      pts[i].y += (pts[i].ty - pts[i].y) * lf;
      pts[i].z += (pts[i].tz - pts[i].z) * lf;
    }

    if (!reducedMotion) {
      camX += (tgtCamX - camX) * lf * 0.3;
      camY += (tgtCamY - camY) * lf * 0.3;
    }

    projectAll();

    for (var j = 0; j < N; j++) sortIdx[j] = j;
    sortIdx.sort(function (a, b) { return pts[b].dp - pts[a].dp; });

    ctx.clearRect(0, 0, w, h);

    var connStep = isMobile ? 4 : 2;
    ctx.lineWidth = 0.6;
    for (var ci = 0; ci < N - connStep; ci += connStep) {
      var a = pts[ci], b = pts[ci + connStep];
      var dsx = a.sx - b.sx, dsy = a.sy - b.sy;
      var d2 = dsx * dsx + dsy * dsy;
      if (d2 < 3600) {
        var dist = Math.sqrt(d2);
        var alpha = 0.15 * (1 - dist / 60);
        if (alpha > 0.01) {
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = ci % 7 === 0 ? SECONDARY : INK;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }

    var sideConn = SIDE;
    ctx.lineWidth = 0.4;
    for (var ri = 0; ri < N - sideConn; ri += sideConn) {
      var ra = pts[ri], rb = pts[ri + sideConn];
      var rdx = ra.sx - rb.sx, rdy = ra.sy - rb.sy;
      var rd2 = rdx * rdx + rdy * rdy;
      if (rd2 < 2500) {
        var rdist = Math.sqrt(rd2);
        ctx.globalAlpha = 0.08 * (1 - rdist / 50);
        ctx.strokeStyle = ORANGE_DIM;
        ctx.beginPath();
        ctx.moveTo(ra.sx, ra.sy);
        ctx.lineTo(rb.sx, rb.sy);
        ctx.stroke();
      }
    }

    for (var di = 0; di < N; di++) {
      var idx = sortIdx[di];
      var p = pts[idx];
      var radius = Math.max(1.1, (p.col === SECONDARY ? 3.1 : 2.6) * p.sc);
      var depthAlpha = 0.35 + 0.55 * (1 - (p.dp + 200) / 400);
      depthAlpha = Math.max(0.18, Math.min(0.95, depthAlpha));

      var ox = 0, oy = 0;
      if (pointerActive && !reducedMotion) {
        var pdx = p.sx - pointerX, pdy = p.sy - pointerY;
        var pd = Math.sqrt(pdx * pdx + pdy * pdy);
        if (pd < 70 && pd > 0.1) {
          var push = (70 - pd) * 0.35;
          ox = (pdx / pd) * push;
          oy = (pdy / pd) * push;
        }
      }

      ctx.globalAlpha = depthAlpha;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.sx + ox, p.sy + oy, radius, 0, 6.2832);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    if (!firstDrawDone) {
      firstDrawDone = true;
      var hero = document.querySelector('.hero');
      if (hero) hero.classList.add('js-art-ready');
    }

    if (wantsLoop()) animId = requestAnimationFrame(draw);
    else animId = null;
  }

  function wantsLoop() {
    return !reducedMotion && !docHidden && !offscreen;
  }

  function kick() {
    if (wantsLoop()) {
      if (!animId) { lastTs = performance.now(); animId = requestAnimationFrame(draw); }
    } else {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      draw(performance.now());
    }
  }

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    w = rect.width;
    h = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var shape = this.getAttribute('data-shape');
      setShape(shape);
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-shape') === shape ? 'true' : 'false');
      });
      kick();
    });
  });

  canvas.addEventListener('pointermove', function (e) {
    if (reducedMotion) return;
    var rect = canvas.getBoundingClientRect();
    pointerX = (e.clientX - rect.left) * (w / rect.width);
    pointerY = (e.clientY - rect.top) * (h / rect.height);
    pointerActive = true;
    tgtCamX = BASE_PITCH + ((pointerY / h) - 0.5) * 0.35;
    tgtCamY = ((pointerX / w) - 0.5) * 0.35;
  });
  canvas.addEventListener('pointerleave', function () {
    pointerActive = false;
    tgtCamX = BASE_PITCH;
    tgtCamY = 0;
  });

  canvas.style.touchAction = 'pan-y';

  document.addEventListener('visibilitychange', function () {
    docHidden = document.hidden;
    kick();
  });

  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      offscreen = !entries[0].isIntersecting;
      kick();
    }, { threshold: 0 }).observe(canvas);
  }

  function onRMChange() {
    reducedMotion = mqRM.matches;
    if (reducedMotion) snapPositions();
    kick();
  }
  if (mqRM.addEventListener) mqRM.addEventListener('change', onRMChange);
  else if (mqRM.addListener) mqRM.addListener(onRMChange);

  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); kick(); }).observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', function () { resize(); kick(); });
  }

  resize();
  setShape('noise');
  snapPositions();
  kick();
})();
