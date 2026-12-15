const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '../redesign/editorial/index.html'), 'utf8');
jest.mock('../redesign/editorial/vendor/number-flow.js', () => ({}));

beforeEach(() => {
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});

afterEach(() => document.body.replaceChildren());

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

test('Tide renders all project and role illustrations even with reduced motion', () => {
  const observe = jest.fn();
  const originalObserver = window.IntersectionObserver;
  const originalMedia = window.matchMedia;
  window.IntersectionObserver = jest.fn(() => ({ observe }));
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
    expect(observe).toHaveBeenCalledTimes(3);
    projects[1].dispatchEvent(new MouseEvent('pointermove', { clientX: 45, clientY: 30 }));
    expect(projects[1].style.getPropertyValue('--dx')).toBe('');
  } finally {
    window.IntersectionObserver = originalObserver;
    window.matchMedia = originalMedia;
  }
});
