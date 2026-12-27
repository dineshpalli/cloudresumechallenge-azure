const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'../redesign/editorial/index.html'),'utf8');
const date = '2026-03-19';
const data = { asOf:date, totals:{[date]:2}, changes:{[date]:{added:1,removed:2}},
  siteDays:[{date,commits:1,added:1,removed:0}] };
const total=()=>document.querySelector('#activity-total').textContent;
const setup=async payload=>{
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
  global.fetch=jest.fn(async()=>({ok:true,json:async()=>payload}));
  global.ResizeObserver=class {observe(){}};
  jest.isolateModules(()=>require('../redesign/editorial/activity'));
  await new Promise(resolve=>setTimeout(resolve,0));
};
afterEach(()=>{delete global.fetch;delete global.ResizeObserver;document.body.replaceChildren()});
const combined={...data,bitbucket:[{date,commits:4,added:20,removed:4}]};
const breakdown='GitHub · 2 contributions / Bitbucket · 4 commits';
const hover=button=>button.dispatchEvent(Object.assign(new Event('pointerenter'),{pointerType:'mouse'}));

test('one combined map defaults to lines changed and keeps the daily breakdown on both metrics',async()=>{
  await setup(combined);
  expect(document.querySelectorAll('#activity .history-switch')).toHaveLength(1);
  const modes=[...document.querySelectorAll('#activity .history-switch button')];
  expect(modes.map(button=>button.textContent)).toEqual(['Lines changed','Contributions']);
  expect(modes[0]).toHaveAttribute('aria-pressed','true');
  expect(total()).toBe('27 lines changed · 1 active day');
  const squares=document.querySelectorAll('.week-grid button');
  expect(squares).toHaveLength(366);
  const detail=document.querySelector('#history-detail');
  const hint=detail.textContent;
  hover(squares[365]);
  expect(detail).toHaveTextContent('19 Mar 2026 · +21 added · −6 removed');
  expect(detail).toHaveTextContent(breakdown);
  squares[365].dispatchEvent(new Event('pointerleave'));
  expect(detail.textContent).toBe(hint);
  modes[1].click();
  expect(modes[1]).toHaveAttribute('aria-pressed','true');
  expect(total()).toBe('6 contributions · 1 active day');
  hover(document.querySelector('.week-grid button:last-child'));
  expect(detail).toHaveTextContent(breakdown);
  expect(detail).not.toHaveTextContent('added');
  modes[0].click();
  expect(total()).toBe('27 lines changed · 1 active day');
});

test('Push and Pull only shows distinct sport names per date and preserves the coding selection',async()=>{
  await setup({...combined, workoutSample:true, workouts:{
    [date]:['Traditional Strength Training','Running','Running'],
    '2026-03-18':['Walking'],
    '2026-03-17':['Running','Walking','Traditional Strength Training'],
    '2026-03-16':[{sport:'Running',minutes:45},'unknown'],
    '2024-01-01':['Cycling']
  }});
  const day=document.querySelector('.history-day:last-child');
  const status=document.querySelector('#history-updated');
  const original=status.textContent;
  const detail=document.querySelector('#history-detail');
  const tab=document.querySelector('[data-metric="fitness"]');
  expect(tab).toHaveTextContent('Push and Pull');
  tab.click();
  expect(document.querySelector('.history-map').getAttribute('aria-label')).toMatch(/^Push and Pull · Workout types by day/);
  expect([...document.querySelectorAll('.sport-key')].map(e=>e.textContent)).toEqual(['Running','Traditional Strength Training','Walking']);
  day.click();
  expect(detail.textContent).toBe('19 Mar 2026 · Running / Traditional Strength Training');
  expect(day.getAttribute('aria-label')).toBe(detail.textContent);
  expect(day).not.toHaveAttribute('data-level');
  expect(day.style.getPropertyValue('--sport-fill')).toContain('linear-gradient');
  expect(day.previousElementSibling.previousElementSibling.style.getPropertyValue('--sport-fill')).toContain('conic-gradient');
  expect(status.textContent).toBe('Sample data');
  hover(day.previousElementSibling.previousElementSibling.previousElementSibling);
  expect(detail.textContent).toBe('16 Mar 2026 · No activity shown');
  document.querySelector('button[data-metric="lines"]').click();
  expect(day.style.getPropertyValue('--sport-fill')).toBe('');
  expect(total()).toBe('27 lines changed · 1 active day');
  expect(status.textContent).toBe(original);
  expect(detail).toHaveTextContent(breakdown);
});

test('tap pins a day and keyboard focus reveals the source counts without a hover',async()=>{
  await setup(combined);
  const detail=document.querySelector('#history-detail');
  const day=document.querySelector('.week-grid button:last-child');
  day.click();
  day.dispatchEvent(new Event('pointerleave'));
  expect(detail).toHaveTextContent(breakdown);
  day.focus();
  day.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
  expect(detail).toHaveTextContent('GitHub · 0 contributions / Bitbucket · 0 commits');
  document.activeElement.blur();
  expect(detail).toHaveTextContent(breakdown);
});

test('GitHub alone still works when Bitbucket and website history are unavailable',async()=>{
  await setup({...data,siteDays:undefined});
  expect(total()).toBe('3 lines changed · 1 active day');
  const day=document.querySelector('.week-grid button:last-child');
  expect(day).toHaveAccessibleName(/GitHub · 2 contributions/);
  expect(day).not.toHaveAccessibleName(/Bitbucket/);
});

test('a pinned day and calendar position survive both metric buttons and repeat clicks',async()=>{
  await setup(combined);
  const scroll=document.querySelector('.week-scroll');
  const day=document.querySelector('.history-day');
  const detail=document.querySelector('#history-detail');
  const modes=document.querySelectorAll('.metric button');
  scroll.scrollLeft=8;
  day.focus();
  day.click();
  const original=detail.textContent;
  for(const mode of [modes[0],modes[1],modes[1],modes[0]]){
    mode.focus();
    mode.click();
    expect(document.querySelector('.chosen')).toBe(day);
    expect(day.tabIndex).toBe(0);
    expect(scroll.scrollLeft).toBe(8);
    expect(detail.textContent).toBe(day.getAttribute('aria-label'));
    expect(detail.textContent.includes('added')).toBe(mode.dataset.metric==='lines');
  }
  expect(detail.textContent).toBe(original);
});

test('both cutoffs are shown, stale data and days with missing coverage are identified',async()=>{
  const clock=jest.spyOn(Date,'now').mockReturnValue(Date.parse('2026-03-19T15:00:00Z'));
  try {
    await setup({...data,refreshedAt:'2026-03-19T00:15:00Z',bitbucketRefreshedAt:'2026-03-17T00:00:00Z',
      bitbucket:[{date:'2026-03-17',commits:2,added:4,removed:1}]});
    const status=document.querySelector('#history-updated');
    expect(status).toHaveTextContent(/Last sync \(UTC\) · GitHub 19 Mar,? 00:15 · Bitbucket 17 Mar,? 00:00 \(delayed\)/);
    const days=[...document.querySelectorAll('.history-day')];
    for(const mode of document.querySelectorAll('.metric button')){
      mode.click();
      expect(days.at(-1)).toHaveAccessibleName(/Partial day.*Bitbucket · pending/s);
      expect(days.at(-3)).toHaveAccessibleName(/Partial day.*Bitbucket · 2 commits/s);
      expect(days.at(-4)).not.toHaveAccessibleName(/Partial day/);
    }
    await setup({...data,refreshedAt:'2026-03-19T00:15:00Z',bitbucketRefreshedAt:'2026-03-20T01:00:00Z'});
    expect(document.querySelector('.history-day')).toHaveAccessibleName(/Bitbucket · outside snapshot/);
    await setup({...data,refreshedAt:'2026-03-16T00:15:00Z'});
    expect(document.querySelector('#history-updated')).toHaveTextContent(/GitHub .*delayed.*Bitbucket unavailable/);
  } finally {clock.mockRestore();}
});

test('workout legend is confined to the last 366 days and excludes unnamed types',async()=>{
  await setup({...combined, workouts:{
    '2025-03-18':['Climbing'], '2025-03-19':['Rowing','RowErg'],
    '2026-03-18':['Cross Training','Other','Cardio','SkiErg','Cross Country Skiing'],
    [date]:['CrossFit'], '2026-03-20':['Swimming']
  }});
  document.querySelector('[data-metric="fitness"]').click();
  const keys=[...document.querySelectorAll('.sport-key')];
  expect(keys.map(el=>el.textContent)).toEqual([
    'Cross Country Skiing','Cross Training','CrossFit','RowErg','Rowing','SkiErg'
  ]);
  const last=document.querySelector('.history-day:last-child');
  expect(last.style.getPropertyValue('--sport-fill')).toBe('#ff2634');
  expect(last.previousElementSibling.getAttribute('aria-label')).not.toMatch(/Other|Cardio/);
});
