const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '../redesign/editorial/index.html'), 'utf8');
jest.mock('../redesign/editorial/vendor/number-flow.js', () => ({}));

beforeEach(() => {
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});

afterEach(() => document.body.replaceChildren());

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
