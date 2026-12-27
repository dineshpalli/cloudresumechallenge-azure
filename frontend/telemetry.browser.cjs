// Run npm run test:telemetry after npx playwright-core install chromium,
// or set CHROME to the path of a local Chrome executable.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');

test('weekday centers and pinned dates follow the real responsive calendar',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:850}});
  const root=path.join(__dirname,'redesign/editorial');
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  // Exercise the real markup and styles without touching the visitor counter.
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='test.local') return route.abort();
    if(url.pathname==='/api/activity') return route.fulfill({json:{
      asOf:'2026-12-26',totals:{},changes:{},refreshedAt:'2026-12-26T00:15:00Z',
      bitbucketRefreshedAt:'2026-12-26T00:24:00Z',
      workouts:{
        '2026-12-26':['CrossFit','RowErg','Running','Swimming','Walking','Yoga'],
        '2026-12-25':['Wheelchair Run Pace','High Intensity Interval Training','Cross Training'],
        '2026-12-24':['Traditional Strength Training','Functional Strength Training','Hiking'],
        '2026-12-23':['Pickleball','Table Tennis','SkiErg','Soccer','Other']
      },
    }});
    if(url.pathname==='/api/visits') return route.fulfill({json:{count:1082}});
    const file=url.pathname.slice(1)||'index.html';
    const base=file.startsWith('images/') ? __dirname : root;
    return route.fulfill({path:path.join(base,file)});
  });
  await page.goto('https://test.local/#activity');
  await page.waitForSelector('.history-day',{timeout:5000});
  await page.evaluate(()=>document.fonts.ready);
  const position=()=>page.locator('.week-scroll').evaluate(el=>el.scrollLeft);
  assert.ok(await position()>300);
  await page.locator('.history-day').last().focus();
  for(const key of ['Home','ArrowRight','Enter']) await page.keyboard.press(key);
  const before=await position();
  for(const name of ['contributions','contributions','lines']){
    await page.locator('[data-metric='+name+']').click();
    assert.equal(await position(),before);
    assert.match(await page.locator('#history-detail').innerText(),/^2 Jan 2026/);
  }
  for(const width of [400,320,580,581,670,671,768,1050,1051,1280,1440,2505]){
    await page.setViewportSize({width,height:850});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const geometry=await page.evaluate(()=>{
      const rect=el=>el.getBoundingClientRect();
      const center=el=>rect(el).top+rect(el).height/2;
      const frame=rect(document.querySelector('.week-scroll'));
      const day=rect(document.querySelector('.chosen'));
      const cells=[...document.querySelectorAll('.history-day')];
      const offsets=[...document.querySelectorAll('.weekday-labels span')].map((label,i)=>
        center(label)-center(cells.find(c=>Number(c.style.gridRowStart)===3+2*i)));
      return {offsets,visible:day.left>=frame.left && day.right<=frame.right,
        fits:document.documentElement.scrollWidth<=innerWidth};
    });
    assert.ok(geometry.visible && geometry.fits && geometry.offsets.every(n=>Math.abs(n)<1),
      width+'px '+JSON.stringify(geometry));
  }
  await page.locator('[data-metric="fitness"]').click();
  assert.equal(await page.locator('.sport-key').count(),16);
  for(const width of [1440,1051,768,510,401,390,375,360,320]){
    await page.setViewportSize({width,height:850});
    const fits=await page.locator('#activity').evaluate(section=>{
      const legend=section.querySelector('#activity-total').getBoundingClientRect();
      const control=section.querySelector('.history-switch').getBoundingClientRect();
      const buttons=section.querySelectorAll('.history-switch button');
      const singleLine=[...buttons].every(button=>{
        const style=getComputedStyle(button);
        return button.clientHeight<=parseFloat(style.lineHeight)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+1;
      });
      return singleLine && document.documentElement.scrollWidth<=innerWidth && legend.top>=control.bottom &&
        [...section.querySelectorAll('.sport-key')].every(key=>key.scrollWidth<=key.clientWidth+1);
    });
    assert.ok(fits,'Workout legend at '+width+'px');
  }
  assert.deepEqual(errors,[]);
});
