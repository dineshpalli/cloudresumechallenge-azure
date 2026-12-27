const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '../redesign/editorial/index.html'), 'utf8');

function pointer(element, event, pointerType = 'mouse') {
  element.dispatchEvent(Object.assign(new Event(event), { pointerType }));
}

beforeEach(() => {
  jest.useFakeTimers();
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
  jest.isolateModules(() => require('../redesign/editorial/easter-eggs'));
});

afterEach(() => {
  jest.useRealTimers();
  document.body.replaceChildren();
});

test('pipeline buttons retain their label, description and accessible name', () => {
  const stages = [...document.querySelectorAll('.flow-step')];
  expect(stages.map(stage => stage.querySelector('.egg-word').textContent))
    .toEqual(['Airbyte', 'Airflow', 'BigQuery', 'dbt', 'BI']);
  for (const stage of stages) {
    const word = stage.querySelector('.egg-word').textContent;
    const sub = stage.querySelector('.flow-sub').textContent;
    expect(stage).toHaveAccessibleName(`${word}, ${sub}`);
    expect(stage.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('only language names animate, with each translation kept in its own script', () => {
  const line = document.querySelector('.lang-line');
  const names = [...line.querySelectorAll('.egg')];
  expect(names.map(button => {
    const native = button.querySelector('.egg-native');
    return [button.getAttribute('aria-label'), native.lang, native.textContent];
  })).toEqual([
    ['Hindi', 'hi', 'हिन्दी'],
    ['Telugu', 'te', 'తెలుగు'],
    ['Italian', 'it', 'Italiano'],
    ['German', 'de', 'Deutsch'],
  ]);
  names.forEach(button => button.remove());
  expect(line).toHaveTextContent('English · · (native) · B2 · B2');
});

test('each pipeline, language and hobby animation responds independently and resets on exit or cancellation', () => {
  const eggs = document.querySelectorAll('.egg');
  expect(eggs).toHaveLength(15);
  for (const egg of eggs) {
    for (const exit of ['pointerleave', 'pointercancel']) {
      pointer(egg, 'pointerenter');
      expect(egg).toHaveClass('hovered');
      expect(document.querySelectorAll('.hovered')).toHaveLength(1);
      pointer(egg, exit);
      expect(egg).not.toHaveClass('hovered');
    }
  }
});

test('a tap plays once and a second activation restarts the timer', () => {
  const stage = document.querySelector('.flow-step');
  pointer(stage, 'pointerenter', 'touch');
  expect(stage).not.toHaveClass('hovered');
  stage.click();
  jest.advanceTimersByTime(1500);
  stage.click();
  jest.advanceTimersByTime(500);
  expect(stage).toHaveClass('playing');
  jest.advanceTimersByTime(1500);
  expect(stage).not.toHaveClass('playing');
});

test.each([
  ['working out', '.lift', 'https://www.strava.com/athletes/101566949'],
  ['creative writing', '.pencil', 'https://www.quora.com/profile/Dinesh-Palli'],
])('%s keeps its animation and opens the correct profile in a new tab', (word, icon, url) => {
  const link = document.querySelector(`.interests a[href="${url}"]`);
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(link.querySelector('.egg-word')).toHaveTextContent(word);
  expect(link.querySelector(icon)).toBeInTheDocument();
});

test('mail folds in stages and reverses from the current crease without restarting', () => {
  const link = document.querySelector('.mail-icon');
  const flap = link.querySelector('.fold-left');
  const crease = link.querySelector('.crease');
  const closed = crease.getAttribute('d');
  const active = jest.spyOn(link, 'matches').mockReturnValue(true);
  pointer(link, 'pointerenter');
  jest.advanceTimersByTime(200);
  expect(crease.getAttribute('d')).not.toBe(closed);
  expect(flap).not.toHaveAttribute('d');
  jest.advanceTimersByTime(390);
  const midFold = flap.getAttribute('d');
  expect(midFold).toBeTruthy();
  expect(midFold).not.toBe(link.querySelector('.fold-right').getAttribute('d'));
  active.mockReturnValue(false);
  pointer(link, 'pointerleave');
  expect(flap).toHaveAttribute('d', midFold);
  jest.advanceTimersByTime(100);
  expect(flap.getAttribute('d')).not.toBe(midFold);
  active.mockReturnValue(true);
  pointer(link, 'pointerenter');
  jest.advanceTimersByTime(1200);
  expect(link.querySelector('.sheet')).toHaveAttribute('transform', 'rotate(45 12 12)');
  active.mockReturnValue(false);
  pointer(link, 'pointerleave');
  jest.advanceTimersByTime(800);
  expect(crease).toHaveAttribute('d', closed);
  expect(flap).not.toHaveAttribute('d');
  expect(jest.getTimerCount()).toBe(0);
});

test('reduced motion goes straight to the folded plane on keyboard focus', () => {
  const original = window.matchMedia;
  window.matchMedia = () => ({ matches: true, addEventListener() {} });
  try {
    document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
    jest.isolateModules(() => require('../redesign/editorial/easter-eggs'));
    const link = document.querySelector('.mail-icon');
    const active = jest.spyOn(link, 'matches').mockReturnValue(true);
    link.focus();
    expect(link.querySelector('.sheet')).toHaveAttribute('transform', 'rotate(45 12 12)');
    active.mockReturnValue(false);
    link.blur();
    expect(link.querySelector('.sheet')).not.toHaveAttribute('transform');
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    window.matchMedia = original;
  }
});
