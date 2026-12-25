const section = document.querySelector('#activity');
const chart = section.querySelector('.history-map');
const total = section.querySelector('#activity-total');
const detail = section.querySelector('#history-detail');
const scopes = [...section.querySelectorAll('.scope button')];
const metrics = section.querySelector('.metric');
const modes = [...metrics.querySelectorAll('button')];

async function init() {
  const response = await fetch('/api/activity');
  if (!response.ok) return;
  const {siteDays: days, totals, asOf, changes} = await response.json();
  if (!days?.length || !totals || !changes || !asOf) return;
  const byDate = new Map(days.map(d => [d.date, d]));
  const number = n => n.toLocaleString('en-US');
  const monthName = new Intl.DateTimeFormat('en-GB', {month:'short', year:'numeric', timeZone:'UTC'});
  const dayName = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
  const label = (n,unit) => number(n)+' '+unit+(n===1?'':'s');
  const cells = [];
  const sum = key => days.reduce((n,d) => n + d[key], 0);
  const added = sum('added'), removed = sum('removed');
  let site = false, lines = false, selected = null, hint = '';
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
    if(site && !count) {
      make(parent,'span','history-day').setAttribute('aria-hidden','true');
      return;
    }
    const button=make(parent,'button','history-day');
    const cell={button,text};
    button.type='button';
    button.dataset.level=levels.filter(n=>n<=count).length;
    button.setAttribute('aria-label', text.includes(' added') ? text : text.replace(' · +',' · added ').replace(' −',', removed '));
    button.tabIndex=(site?cells.length===0:cells.length===calendar.length-1)?0:-1;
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

  function githubCalendar() {
    const first = dayName.format(new Date(calendar[0].date));
    const last = dayName.format(new Date(asOf));
    hint = first+' – '+last;
    chart.setAttribute('aria-label',(lines?'Lines changed':'GitHub contributions')+', '+hint);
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
      const {added=0,removed=0}=changes[date] || {};
      const count=lines?added+removed:(totals[date] || 0);
      amount+=count;
      additions+=added;
      deletions+=removed;
      if(count) active++;
      const text=dayName.format(new Date(date))+' · '+(lines
        ? '+'+number(added)+' added · −'+number(removed)+' removed'
        : label(count,'contribution'));
      const button=square(grid,count,lines?[1,25,150,1000]:[1,2,4,7],text);
      button.style.gridColumn=week+1;
      button.style.gridRow=weekday+2;
    }
    total.textContent=(lines?number(amount)+' lines changed':label(amount,'contribution'))+' · '+label(active,'active day');
    if(lines) hint='+'+number(additions)+' added · −'+number(deletions)+' removed';
    scroll.scrollLeft = scroll.scrollWidth;
  }

  function daily() {
    const axis=make(chart,'div','history-axis');
    axis.setAttribute('aria-hidden','true');
    for(const d of [1,5,10,15,20,25,31]) make(axis,'span','',d).style.gridColumn=d;
    chart.setAttribute('aria-label','Daily activity by month');
    const keys=new Set(days.map(d=>d.date.slice(0,7)));
    for(const key of keys) {
      const first=new Date(key+'-01T00:00:00Z');
      const end=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0));
      const group=make(chart,'div','history-month');
      make(group,'span','month-label',monthName.format(first));
      const row=make(group,'div','month-dates');
      row.style.setProperty('--first',(first.getUTCDay()+6)%7+1);
      for(let d=1;d<=end.getUTCDate();d++) {
        const date=key+'-'+String(d).padStart(2,'0');
        const name=dayName.format(new Date(date));
        const data=byDate.get(date);
        const count=data?(lines?data.added+data.removed:data.commits):0;
        square(row,count,lines?[1,25,150,1000]:[1,2,4,7],data?name+' · '+label(data.commits,'commit')+' · +'+number(data.added)+' −'+number(data.removed):'');
      }
    }
    hint=lines?'+'+number(added)+' added · −'+number(removed)+' removed':'One square per day · Active months only';
  }

  function draw() {
    chart.replaceChildren();
    chart.classList.toggle('rolling',!site);
    selected=null;
    cells.length=0;
    modes[0].textContent=site?'Commits':'Contributions';
    scopes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(site))));
    section.querySelector('.history-intro p').hidden=!site;
    modes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(lines))));
    if(site) {
      total.textContent=lines?number(added+removed)+' lines changed':label(sum('commits'),'commit')+' · '+days.length+' active days';
      daily();
    } else {
      githubCalendar();
    }
    describe(null);
  }
  scopes.forEach((el,i)=>el.addEventListener('click',()=>{site=!!i; draw();}));
  modes.forEach((el,i)=>el.addEventListener('click',()=>{lines=!!i; draw();}));
  chart.addEventListener('keydown',e=>{
    const index=cells.findIndex(c=>c.button===e.target);
    if(index<0) return;
    const moves=site?{ArrowLeft:-1,ArrowRight:1}:{ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1};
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
  draw();
  section.hidden=false;
  if (location.hash === '#activity') section.scrollIntoView();
}

init().catch(() => {
  // Leave the original footer visible on static previews and before the first sync.
  section.hidden = true;
});
