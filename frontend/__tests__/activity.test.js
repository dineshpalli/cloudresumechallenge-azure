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
