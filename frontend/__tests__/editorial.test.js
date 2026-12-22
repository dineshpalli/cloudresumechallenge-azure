const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '../redesign/editorial/index.html'), 'utf8');
jest.mock('../redesign/editorial/vendor/number-flow.js', () => ({}));

beforeEach(() => {
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});

afterEach(() => document.body.replaceChildren());

test('the folding envelope keeps an accessible email link in the contact row', () => {
  const mail = document.querySelector('#contact .contact-social a[href^="mailto:"]');
  expect(mail).toHaveAttribute('href', 'mailto:himself@dineshpalli.com');
  expect(mail).toHaveAccessibleName(/email.*himself@dineshpalli\.com/i);
  expect(mail.querySelector('.mail-paper')).toHaveAttribute('aria-hidden', 'true');
});

test('only the I build line types at nine characters per second and respects motion preferences', () => {
  document.getElementById('data-canvas').remove();
  const { matchMedia, IntersectionObserver } = window;
  const preference = { matches: false, addEventListener: jest.fn() };
  window.matchMedia = () => preference;
  let visibility;
  window.IntersectionObserver = jest.fn(callback => {
    visibility = callback;
    return { observe: jest.fn() };
  });
  jest.useFakeTimers();
  try {
    jest.isolateModules(() => require('../redesign/editorial/creative'));
    const build = document.querySelector('.pitch-build .pitch-type');
    const slogan = document.querySelector('.hero-pitch > .pitch-track');
    expect(slogan.querySelector('.pitch-type')).toBeNull();
    expect(slogan.children).toHaveLength(3);
    const first = build.firstChild;
    expect(build).toHaveAttribute('aria-hidden', 'true');
    expect(first.textContent).toBe('');
    jest.advanceTimersByTime(450);
    expect(first.textContent).toBe('r');
    jest.advanceTimersByTime(1000);
    expect(first.textContent).toBe('reliable &');
    expect(build.textContent).toBe('reliable & scalable pipelines.');
    visibility([{ isIntersecting: false }]);
    jest.advanceTimersByTime(2000);
    expect(first.textContent).toBe('reliable &');
    visibility([{ isIntersecting: true }]);
    jest.advanceTimersByTime(2400);
    expect(first.textContent).toBe(build.textContent);
    jest.advanceTimersByTime(600);
    expect(first.textContent).toBe('');
    expect(build.textContent).toBe('trusted & tested models.');
    preference.matches = true;
    preference.addEventListener.mock.calls[0][1]();
    expect(document.querySelector('.pitch-type')).toBeNull();
    expect(document.querySelector('.pitch-track').firstElementChild.textContent).toBe('reliable & scalable pipelines.');
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
    window.matchMedia = matchMedia;
    window.IntersectionObserver = IntersectionObserver;
  }
});

test('coverage has a static fallback and keeps both readings in sync with the chart', () => {
  const chart = document.querySelector('.coverage');
  expect(chart).not.toBeVisible();
  expect(document.querySelector('.engineering-intro p')).toHaveTextContent(/about 1%.*past 80%/);

  const number = chart.querySelector('number-flow');
  number.update = jest.fn();
  jest.isolateModules(() => require('../redesign/editorial/coverage'));
  expect(chart).toBeVisible();
  expect(number.respectMotionPreference).toBe(true);

  function checkReading(qualifier, value) {
    expect(number.update).toHaveBeenLastCalledWith(value);
    expect(chart.querySelector('.qualifier')).toHaveTextContent(qualifier);
    expect(chart.querySelector('.coverage-strip').style.getPropertyValue('--coverage')).toBe(value + '%');
    expect(chart.querySelector('output')).toHaveTextContent(`${qualifier} ${value}% article tracking coverage`);
  }
  checkReading('Over', 80);
  chart.querySelector('[value="before"]').click();
  checkReading('About', 1);
  chart.querySelector('[value="after"]').click();
  checkReading('Over', 80);
});

test.each(['career-timeline', 'degree-list'])('%s supports keyboard navigation and independent expansion', id => {
  document.getElementById('data-canvas').remove();
  jest.isolateModules(() => require('../redesign/editorial/creative'));
  const group = document.getElementById(id);
  const entries = [...group.querySelectorAll('details')];
  const first = entries[0].querySelector('summary');
  const last = entries[entries.length - 1].querySelector('summary');
  const toggle = document.querySelector(`button[aria-controls="${id}"]`);
  const press = key => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  first.focus();
  press('ArrowUp');
  expect(last).toHaveFocus();
  press('ArrowDown');
  expect(first).toHaveFocus();
  press('End');
  expect(last).toHaveFocus();
  press('Home');
  expect(first).toHaveFocus();
  expect(entries.every(entry => !entry.open)).toBe(true);

  first.click();
  expect(entries.filter(entry => entry.open)).toEqual([entries[0]]);
  toggle.click();
  expect(entries.every(entry => entry.open)).toBe(true);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  toggle.click();
  expect(entries.every(entry => !entry.open)).toBe(true);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('Tide renders all illustrations without starting animations on scroll', () => {
  const originalObserver = window.IntersectionObserver;
  const originalMedia = window.matchMedia;
  window.IntersectionObserver = jest.fn();
  window.matchMedia = () => ({ matches: false, addEventListener: jest.fn() });
  try {
    jest.isolateModules(() => require('../redesign/editorial/tide-art'));
    const projects = document.querySelectorAll('.project .tide-scene');
    const roles = document.querySelectorAll('.role-art.tide-scene');
    expect(projects).toHaveLength(3);
    expect(roles).toHaveLength(17);
    for (const art of [...projects, ...roles]) {
      expect(art.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
    expect(window.IntersectionObserver).not.toHaveBeenCalled();
    for (const project of projects) {
      project.dispatchEvent(new MouseEvent('pointermove', { clientX: 45, clientY: 30 }));
      expect(project.querySelector('.pupils[transform], .follow[transform]')).toBeNull();
    }
  } finally {
    window.IntersectionObserver = originalObserver;
    window.matchMedia = originalMedia;
  }
});

test('SelfAdapt moves the lens and clip together and clears both on exit', () => {
  const originalMedia = window.matchMedia;
  const originalPoint = window.DOMPoint;
  const media = { matches: true, addEventListener: jest.fn() };
  window.matchMedia = () => media;
  // jsdom has no SVG geometry APIs. Treat screen coordinates as SVG coordinates.
  window.DOMPoint = jest.fn((x, y) => ({ matrixTransform: () => ({ x, y }) }));
  try {
    jest.isolateModules(() => require('../redesign/editorial/tide-art'));
    const art = document.querySelector('[data-art="lens-art"]');
    const parts = art.querySelectorAll('.follow');
    expect(parts).toHaveLength(2);
    art.querySelector('svg').getScreenCTM = () => ({ inverse: () => ({}) });
    for (const exit of ['pointerleave', 'pointercancel']) {
      for (const x of [326, 126]) {
        art.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: 183 }));
        for (const part of parts) {
          expect(part).toHaveAttribute('transform', `translate(${x > 226 ? 37 : -37} 0)`);
        }
      }
      art.dispatchEvent(new Event(exit));
      for (const part of parts) expect(part).not.toHaveAttribute('transform');
    }
  } finally {
    window.matchMedia = originalMedia;
    if (originalPoint) window.DOMPoint = originalPoint;
    else delete window.DOMPoint;
  }
});

test.each(['noise', 'structure', 'signal'])('%s dots react locally to falling confetti and recover', mode => {
  const { matchMedia, IntersectionObserver, ResizeObserver, requestAnimationFrame } = window;
  const rect = { left: 500, top: 60, width: 400, height: 325 };
  const observer = jest.fn(() => ({ observe() {} }));
  window.IntersectionObserver = window.ResizeObserver = observer;
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const hero = document.querySelector('.hero');
  hero.querySelector('.hero-pitch').remove();
  // Run two identical rotations. Only the second gets a falling piece.
  function simulate(hit) {
    document.body.replaceChildren(hero.cloneNode(true));
    document.querySelector(`input[value="${mode}"]`).checked = true;
    const canvas = document.querySelector('#data-canvas');
    canvas.getBoundingClientRect = canvas.parentElement.getBoundingClientRect = () => rect;
    let next, points;
    const ctx = {
      setTransform() {}, clearRect() { points = []; }, beginPath() {}, fill() {},
      arc(x, y) { points.push([x, y]); }
    };
    canvas.getContext = () => ctx;
    window.requestAnimationFrame = fn => { next = fn; return 1; };
    jest.isolateModules(() => require('../redesign/editorial/creative'));
    next(40);
    if (hit) {
      const [x, y] = points[Math.floor(points.length / 2)];
      const piece = { size: 9, life: 1.8, x: x + rect.left, prevX: x + rect.left,
        prevY: y + rect.top - 24, y: y + rect.top + 24 };
      canvas.dispatchEvent(new CustomEvent('confetti-frame', { detail: { particles: [piece], t: 0.4 } }));
      expect(piece.density).toBeGreaterThan(0);
      expect(piece.density).toBeLessThanOrEqual(1);
      expect(Number.isFinite(piece.currentX + piece.currentY)).toBe(true);
    }
    next(80);
    const during = points;
    for (let time = 120; time <= 1480; time += 40) next(time);
    return { during, after: points };
  }
  try {
    const control = simulate(false);
    const hit = simulate(true);
    const distances = hit.during.map(([x, y], i) =>
      Math.hypot(x - control.during[i][0], y - control.during[i][1]));
    expect(Math.max(...distances)).toBeGreaterThan(3);
    expect(distances.filter(d => d > 0).length).toBeLessThan(distances.length / 3);
    expect(hit.after).toEqual(control.after);
  } finally {
    Object.assign(window, { matchMedia, IntersectionObserver, ResizeObserver, requestAnimationFrame });
  }
});

test('a visit increments once per tab and rolls the entire changing suffix', async () => {
  const { matchMedia, fetch } = window;
  window.matchMedia = () => ({ matches: false });
  window.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ count: 1100 }) }));
  try {
    let visits;
    jest.isolateModules(() => { visits = require('../redesign/editorial/motion/visits'); });
    await visits.registerVisit();
    const pill = document.querySelector('.visit-count');
    expect(pill).toHaveAccessibleName('1,100 visits. Celebrate with confetti');
    expect(pill.querySelector('.visit-reel').innerHTML).toBe('<span>099<br>100</span>');
    await visits.registerVisit();
    expect(window.fetch.mock.calls.map(([url, opts]) => [url, opts.method])).toEqual([
      ['/api/visits', 'POST'], ['/api/visits', 'GET'],
    ]);
    expect(pill.querySelector('.visit-total')).toHaveTextContent('1,100');
    sessionStorage.removeItem('portfolio-visit');
    window.fetch.mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({ count: 1101 }) });
    await visits.registerVisit();
    expect(pill).toHaveAccessibleName('1,101 visits. Celebrate with confetti');
    expect(pill.querySelector('.visit-reel')).toBeNull();
    expect(sessionStorage.getItem('portfolio-visit')).toBe('1');
    window.fetch.mockResolvedValueOnce({ ok: false });
    await visits.registerVisit();
    expect(pill.querySelector('.visit-total')).toHaveTextContent('Celebrate');
  } finally {
    sessionStorage.removeItem('portfolio-visit');
    Object.assign(window, { matchMedia, fetch });
  }
});

test.each(['noise', 'structure', 'signal'])('a widescreen burst reaches the %s dots from the corner', mode => {
  const { matchMedia, IntersectionObserver, ResizeObserver, innerWidth, innerHeight } = window;
  Object.assign(window, { innerWidth: 2505, innerHeight: 1393 });
  window.IntersectionObserver = window.ResizeObserver = jest.fn(() => ({ observe() {} }));
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  document.querySelector('.hero-pitch').remove();
  document.querySelector(`input[value="${mode}"]`).checked = true;
  const dots = document.querySelector('#data-canvas');
  dots.getBoundingClientRect = dots.parentElement.getBoundingClientRect = () =>
    ({ left: 1315, top: 48, width: 602, height: 490 });
  const canvas = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform() {}, arc() {}, scale() {}, translate() {}, clearRect() {}, save() {}, restore() {},
    rotate() {}, beginPath() {}, moveTo() {}, quadraticCurveTo() {}, fill() {}, fillRect() {}
  });
  jest.useFakeTimers();
  let seed = 123;
  const random = jest.spyOn(Math, 'random').mockImplementation(() => (seed = seed * 16807 % 2147483647) / 2147483647);
  try {
    jest.isolateModules(() => {
      require('../redesign/editorial/creative');
      require('../redesign/editorial/motion/visits');
    });
    const pill = document.querySelector('.visit-count');
    pill.getBoundingClientRect = () => ({ left: 2364, top: 10, width: 131, height: 36 });
    const hits = new Set();
    dots.addEventListener('confetti-frame', ({ detail }) => {
      for (const piece of detail.particles) if (piece.density > 0) hits.add(piece);
    });
    pill.click();
    jest.advanceTimersByTime(1400);
    expect(hits.size).toBeGreaterThan(30);
  } finally {
    random.mockRestore();
    jest.useRealTimers();
    canvas.mockRestore();
    Object.assign(window, { matchMedia, IntersectionObserver, ResizeObserver, innerWidth, innerHeight });
  }
});

test('confetti slows in dense dots, drifts with their motion and accelerates on exit', () => {
  const { matchMedia, IntersectionObserver, requestAnimationFrame, innerWidth, innerHeight } = window;
  const ctx = {
    scale() {}, translate() {}, clearRect() {}, save() {}, restore() {}, rotate() {},
    beginPath() {}, moveTo() {}, quadraticCurveTo() {}, fill() {}, fillRect() {}
  };
  const canvas = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  window.IntersectionObserver = jest.fn(() => ({ observe() {} }));
  window.matchMedia = () => ({ matches: false });
  let frame;
  window.requestAnimationFrame = fn => { frame = fn; return 1; };
  jest.useFakeTimers({ doNotFake: ['requestAnimationFrame'] });
  try {
    jest.isolateModules(() => require('../redesign/editorial/motion/visits'));
    let hit, free;
    document.querySelector('#data-canvas').addEventListener('confetti-frame', ({ detail }) => {
      if (!hit) {
        [hit, free] = detail.particles;
        Object.assign(hit, { vx: 0, vy: 450, x: 0, y: 0 });
        Object.assign(free, hit);
      }
      if (detail.t <= 0.2) Object.assign(hit, { density: 1, currentX: 70, currentY: 0 });
    });
    document.querySelector('.visit-count').click();
    frame(0);
    for (let t = 20; t <= 220; t += 20) frame(t);
    expect(hit.y).toBeLessThan(free.y / 2);
    expect(hit.vx).toBeGreaterThan(30);
    expect(hit.clock).toBeLessThan(free.clock);
    const exitSpeed = hit.vy;
    for (let t = 240; t <= 520; t += 20) frame(t);
    expect(hit.vy).toBeCloseTo(exitSpeed + 620 * 0.3);
    expect(free.y).toBeCloseTo(450 * 0.52 + 310 * 0.52 ** 2);

    // Rotation should resize the backing store without sweeping across unrelated dots.
    const overlay = document.querySelector('.visit-confetti');
    const oldX = free.x;
    Object.assign(window, { innerWidth: innerHeight, innerHeight: innerWidth });
    frame(540);
    expect(overlay.width).toBe(innerHeight * window.devicePixelRatio);
    expect(overlay.height).toBe(innerWidth * window.devicePixelRatio);
    expect(free.prevX).toBeCloseTo(oldX * innerHeight / innerWidth);
    frame(3250);
    expect(document.querySelector('.visit-confetti')).toBeNull();
  } finally {
    jest.useRealTimers();
    canvas.mockRestore();
    Object.assign(window, { matchMedia, IntersectionObserver, requestAnimationFrame, innerWidth, innerHeight });
  }
});
