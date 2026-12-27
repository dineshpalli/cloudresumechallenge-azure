import {workoutColors as palette} from './workout-types.js';

const section = document.querySelector('#activity');
const chart = section.querySelector('.history-map');
const total = section.querySelector('#activity-total');
const detail = section.querySelector('#history-detail');

async function init() {
  const response = await fetch('/api/activity');
  if (!response.ok) return;
  const {totals, asOf, changes, refreshedAt, bitbucket=[], bitbucketRefreshedAt, workouts, workoutSample} = await response.json();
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
  // Only dates on this calendar contribute to the legend. Keep the order
  // independent of when in the day each workout occurred.
  const activeTypes = new Set(calendar.flatMap(({date}) =>
    Array.isArray(workouts?.[date]) ? workouts[date] : []));
  const sports = Object.keys(palette).filter(sport => activeTypes.has(sport));
  const hasWorkouts = sports.length > 0;
  const workoutLabel = 'Push and Pull';
  if (hasWorkouts) {
    const button = make(section.querySelector('.metric'), 'button', 'workout-mode', workoutLabel);
    button.type = 'button';
    button.dataset.metric = 'fitness';
  }
  const modes = section.querySelectorAll('.metric button');
  const monthShort = new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'});

  // A daily snapshot cannot certify a zero for dates it hasn't covered yet.
  const gitDay=refreshedAt?.slice(0,10) || asOf;
  const workDay=bitbucketRefreshedAt?.slice(0,10);
  const workStart=workDay && new Date(Date.parse(workDay)-365*864e5).toISOString().slice(0,10);
  const hasWork=Boolean(workDay || work.size);
  const sameDay=refreshedAt && gitDay===workDay;
  const sourceDate=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
  function freshness(name, stamp) {
    const time=Date.parse(stamp);
    if (!Number.isFinite(time)) return name+' unavailable';
    const date=sameDay?'':sourceDate.format(time)+' ';
    const stale=Date.now()-time>36*3600000;
    return name+' '+date+stamp.slice(11,16)+(stale?' (delayed)':'');
  }
  const status=section.querySelector('#history-updated');
  const codingStatus='Last sync (UTC) · '+(sameDay?sourceDate.format(new Date(gitDay))+' · ':'')
    +freshness('GitHub',refreshedAt)+' · '+freshness('Bitbucket',bitbucketRefreshedAt);

  function describe(cell) {
    detail.textContent=cell?.text || hint;
  }

  function square(parent) {
    const button=make(parent,'button','history-day');
    const cell={button};
    button.type='button';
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

  // Keep the buttons, focus and pinned date intact when the metric changes.
  const labels = make(chart,'div','weekday-labels');
  labels.setAttribute('aria-hidden','true');
  ['Mon','Wed','Fri'].forEach((name,i)=>{
    make(labels,'span','',name).style.gridRow=3+i*2;
  });
  const scroll = make(chart,'div','week-scroll');
  const grid = make(scroll,'div','week-grid');
  const columns = calendar.at(-1).week+1;
  chart.style.setProperty('--weeks',columns);
  for (const {date,week,weekday} of calendar) {
    if (date.endsWith('-01') && week+3<=columns) {
      const month = make(grid,'span','week-month',monthShort.format(new Date(date)));
      month.style.gridColumn=(week+1)+' / span 3';
      month.setAttribute('aria-hidden','true');
    }
    const button=square(grid);
    button.style.gridColumn=week+1;
    button.style.gridRow=weekday+2;
  }

  const range = dayName.format(new Date(calendar[0].date))+' – '+dayName.format(new Date(asOf));
  function paintDay(i, text, count, levels) {
    const cell=cells[i];
    cell.text=text;
    cell.button.style.removeProperty('--sport-fill');
    cell.button.dataset.level=levels.filter(n=>n<=count).length;
    cell.button.setAttribute('aria-label',text);
  }

  function sportFill(types) {
    const colors=types.map(type=>palette[type]);
    if (colors.length<2) return colors[0] || '';
    if (colors.length===2) return 'linear-gradient(135deg, '+colors[0]+' 50%, '+colors[1]+' 50%)';
    const step=100/colors.length;
    return 'conic-gradient(from 225deg, '+colors.map((color,i)=>
      color+' '+i*step+'% '+(i+1)*step+'%').join(', ')+')';
  }

  function drawWorkouts() {
    status.textContent=workoutSample ? 'Sample data' : '';
    chart.setAttribute('aria-label',workoutLabel+' · Workout types by day, '+range+(workoutSample?' · Sample data':''));
    total.replaceChildren();
    for(const sport of sports) {
      make(total,'span','sport-key',sport).style.setProperty('--sport',palette[sport]);
    }
    for (const [i,{date}] of calendar.entries()) {
      const entries=workouts[date];
      const types=sports.filter(sport=>Array.isArray(entries) && entries.includes(sport));
      const cell=cells[i];
      cell.text=dayName.format(new Date(date))+' · '+(types.join(' / ') || 'No activity shown');
      cell.button.removeAttribute('data-level');
      cell.button.style.setProperty('--sport-fill',sportFill(types));
      cell.button.setAttribute('aria-label',cell.text);
    }
  }

  function drawCoding(lines) {
    status.textContent=codingStatus;
    const platform = hasWork ? 'GitHub and Bitbucket' : 'GitHub';
    chart.setAttribute('aria-label',platform+' '+(lines?'lines changed':'contributions')+', '+hint);
    const levels=lines?[1,25,150,1000]:[1,2,4,7];
    let amount=0, active=0, additions=0, deletions=0;
    for (const [i,{date}] of calendar.entries()) {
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
      const partial=date>=gitDay || (workDay && (date>=workDay || date<workStart));
      const bbCount=workDay && date>workDay ? 'pending'
        : workStart && date<workStart ? 'outside snapshot' : label(commits,'commit');
      const breakdown = 'GitHub · '+label(contributions,'contribution')
        + (hasWork ? ' / Bitbucket · '+bbCount : '');
      const dailyLines = lines ? ' · +'+number(added)+' added · −'+number(removed)+' removed' : '';
      paintDay(i,dayName.format(new Date(date))+dailyLines+(partial?' · Partial day':'')+'\n'+breakdown,count,levels);
    }
    total.textContent=(lines?label(amount,'line')+' changed':label(amount,'contribution'))+' · '+label(active,'active day');
    if(lines) hint+='\n+'+number(additions)+' added · −'+number(deletions)+' removed';
  }

  function draw(metric) {
    modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.metric===metric)));
    section.classList.toggle('show-workouts',metric==='fitness');
    hint=range;
    if(metric==='fitness') drawWorkouts();
    else drawCoding(metric==='lines');
    describe(selected);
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
  draw(hasWorkouts && new URLSearchParams(location.search).get('metric')==='fitness' ? 'fitness' : 'lines');
  section.hidden=false;
  scroll.scrollLeft=scroll.scrollWidth;
  // A narrower viewport can clip a pinned day. Scroll only as far as needed.
  new ResizeObserver(()=>{
    const button=grid.contains(document.activeElement) ? document.activeElement : selected?.button;
    if(!button) return;
    const frame=scroll.getBoundingClientRect(), day=button.getBoundingClientRect();
    if(day.left<frame.left) scroll.scrollLeft+=day.left-frame.left-3;
    else if(day.right>frame.right) scroll.scrollLeft+=day.right-frame.right+3;
  }).observe(scroll);
  if (location.hash === '#activity') section.scrollIntoView();
}

init().catch(() => {
  // Leave the original footer visible on static previews and before the first sync.
  section.hidden = true;
});
