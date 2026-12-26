const section = document.querySelector('#activity');
const chart = section.querySelector('.history-map');
const total = section.querySelector('#activity-total');
const detail = section.querySelector('#history-detail');
const modes = section.querySelectorAll('.metric button');

async function init() {
  const response = await fetch('/api/activity');
  if (!response.ok) return;
  const {totals, asOf, changes, bitbucket=[]} = await response.json();
  if (!totals || !changes || !asOf) return;
  const work = new Map(bitbucket.map(d => [d.date, d]));
  const number = n => n.toLocaleString('en-US');
  const dayName = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
  const label = (n,unit) => number(n)+' '+unit+(n===1?'':'s');
  const cells = [];
  let selected = null, hint = '';
  function make(parent,tag,cls,text='') {
    const item=document.createElement(tag);
    item.className=cls;
    item.textContent=text;
    parent.append(item);
    return item;
  }

  function calendarDays(asOf) {
    const DAY = 864e5, end = Date.parse(asOf + 'T00:00:00Z');
    const start = end - 365 * DAY, offset = new Date(start).getUTCDay();
    return Array.from({ length: 366 }, (_, i) => {
      const d = new Date(start + i * DAY);
      return { date: d.toISOString().slice(0, 10), week: Math.floor((i + offset) / 7), weekday: d.getUTCDay() };
    });
  }

  const calendar = calendarDays(asOf);
  const monthShort = new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'});

  function describe(cell) {
    detail.textContent=cell?.text || hint;
  }

  function square(parent,count,levels,text) {
    const button=make(parent,'button','history-day');
    const cell={button,text};
    button.type='button';
    button.dataset.level=levels.filter(n=>n<=count).length;
    button.setAttribute('aria-label', text);
    button.tabIndex=cells.length===calendar.length-1?0:-1;
    cells.push(cell);
    button.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') describe(cell); });
    button.addEventListener('pointerleave',()=>describe(selected));
    button.addEventListener('focus',()=>{
      for(const other of cells) other.button.tabIndex=other===cell?0:-1;
      describe(cell);
    });
    button.addEventListener('blur',()=>describe(selected));
    button.addEventListener('click',()=>{
      selected?.button.classList.remove('chosen');
      selected=selected===cell?null:cell;
      selected?.button.classList.add('chosen');
      describe(selected);
    });
    return button;
  }

  const resize = new ResizeObserver(() => {
    const scroller = chart.querySelector('.week-scroll');
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  });
  resize.observe(chart);

  function draw(metric) {
    const lines = metric === 'lines';
    modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.metric===metric)));
    chart.replaceChildren();
    selected=null;
    cells.length=0;
    const first = dayName.format(new Date(calendar[0].date));
    const last = dayName.format(new Date(asOf));
    hint = first+' – '+last;
    const platform = work.size ? 'GitHub and Bitbucket' : 'GitHub';
    chart.setAttribute('aria-label',platform+' '+(lines?'lines changed':'contributions')+', '+hint);
    const labels = make(chart,'div','weekday-labels');
    labels.setAttribute('aria-hidden','true');
    ['Mon','Wed','Fri'].forEach((name,i)=>{
      make(labels,'span','',name).style.gridRow=3+i*2;
    });
    const scroll = make(chart,'div','week-scroll');
    const grid = make(scroll,'div','week-grid');
    const columns = calendar.at(-1).week+1;
    chart.style.setProperty('--weeks',columns);
    let amount=0, active=0, additions=0, deletions=0;
    for (const {date,week,weekday} of calendar) {
      if (date.endsWith('-01') && week+3<=columns) {
        const month = make(grid,'span','week-month',monthShort.format(new Date(date)));
        month.style.gridColumn=(week+1)+' / span 3';
        month.setAttribute('aria-hidden','true');
      }
      const git = changes[date];
      const bb = work.get(date);
      const added = (git?.added || 0) + (bb?.added || 0);
      const removed = (git?.removed || 0) + (bb?.removed || 0);
      const contributions = totals[date] || 0;
      const commits = bb?.commits || 0;
      const count=lines?added+removed:contributions+commits;
      amount+=count;
      additions+=added;
      deletions+=removed;
      if(count) active++;
      const breakdown = 'GitHub · '+label(contributions,'contribution')
        + (work.size ? ' / Bitbucket · '+label(commits,'commit') : '');
      const dailyLines = lines ? ' · +'+number(added)+' added · −'+number(removed)+' removed' : '';
      const text = dayName.format(new Date(date))+dailyLines+'\n'+breakdown;
      const button=square(grid,count,lines?[1,25,150,1000]:[1,2,4,7],text);
      button.style.gridColumn=week+1;
      button.style.gridRow=weekday+2;
    }
    total.textContent=(lines?label(amount,'line')+' changed':label(amount,'contribution'))+' · '+label(active,'active day');
    if(lines) hint+='\n+'+number(additions)+' added · −'+number(deletions)+' removed';
    describe(null);
    scroll.scrollLeft = scroll.scrollWidth;
  }

  modes.forEach(button=>button.addEventListener('click',()=>draw(button.dataset.metric)));
  chart.addEventListener('keydown',e=>{
    const index=cells.findIndex(c=>c.button===e.target);
    if(index<0) return;
    const moves={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1};
    const step={...moves,Home:-index,End:cells.length-1-index}[e.key];
    if(step!==undefined) {
      e.preventDefault();
      cells[index+step]?.button.focus();
    }
    if(e.key==='Escape'){
      selected?.button.classList.remove('chosen');
      selected=null;
      describe(null);
    }
  });
  draw('lines');
  section.hidden=false;
  if (location.hash === '#activity') section.scrollIntoView();
}

init().catch(() => {
  // Leave the original footer visible on static previews and before the first sync.
  section.hidden = true;
});
