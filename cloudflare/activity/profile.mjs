import {calendarDays, codingDay} from '../../frontend/redesign/editorial/calendar.js';
import {workoutColors} from '../../frontend/redesign/editorial/workout-types.js';

const colors = ['#1b354d', '#1b6886', '#168d9f', '#29c2bc', '#79efda'];
const titles = {lines: 'Lines changed', contributions: 'Contributions', fitness: 'Push and Pull'};
const dateLabel = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const month = new Intl.DateTimeFormat('en-GB', {month:'short', timeZone:'UTC'});
const number = new Intl.NumberFormat('en-US');

// The SVG contains only formatted dates, counts and labels from the site's fixed palette.
const text = (x,y,label,size=13,color='#aec4d3',weight=500,anchor='start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${label}</text>`;
const square = (x,y,color) => `<rect x="${x}" y="${y}" width="12" height="12" rx="2" fill="${color}"/>`;

// Match the site's diagonal split for two sports and its clockwise sectors for 3+.
function sportCell(x,y,fills) {
  if (fills.length <= 1) return square(x,y,fills[0] || colors[0]);
  const start = 3 * Math.PI / 4;
  function point(i) {
    const angle = start + i * 2 * Math.PI / fills.length;
    return [6 + 10 * Math.cos(angle), 6 + 10 * Math.sin(angle)].map(n => n.toFixed(3)).join(' ');
  }
  const slices = fills.map((color,i) =>
    `<path fill="${color}" d="M6 6 L${point(i)} A10 10 0 0 1 ${point(i+1)} Z"/>`);
  return `<g transform="translate(${x} ${y})" clip-path="url(#tile)">${slices.join('')}</g>`;
}

export function renderCalendar(data, metric) {
  const fitness = metric === 'fitness';
  const days = calendarDays(data.asOf);
  const columns = days.at(-1).week + 1;
  const work = new Map(data.bitbucket?.map(row => [row.date, row]));
  const sports = Object.keys(workoutColors);
  const used = new Set();
  const body = [];
  let active = 0, amount = 0;
  for (const {date, week, weekday} of days) {
    const x = Math.round(57 + week * 764 / columns);
    const y = 69 + weekday * 15;
    if (date.endsWith('-01') && week + 3 <= columns) {
      body.push(text(x,58,month.format(new Date(date))));
    }
    if (fitness) {
      const entries = data.workouts[date];
      const types = sports.filter(sport => Array.isArray(entries) && entries.includes(sport));
      for (const sport of types) used.add(sport);
      if (types.length) active++;
      body.push(sportCell(x,y,types.map(s => workoutColors[s])));
    } else {
      const {count, level} = codingDay(data,date,work.get(date),metric === 'lines');
      amount += count;
      if (count) active++;
      body.push(square(x,y,colors[level]));
    }
  }
  const summary = (fitness ? '' : number.format(amount) + ' · ') +
    active + (fitness ? ' workout day' : ' active day') + (active === 1 ? '' : 's');
  const range = dateLabel.format(new Date(days[0].date)) + ' – ' + dateLabel.format(new Date(data.asOf));
  body.push(text(20,32,titles[metric],21,'#f4faff',700),
    text(819,31,summary,16,fitness ? '#ff8a5b' : colors[4],600,'end'));
  ['Mon','Wed','Fri'].forEach((label,i)=>body.push(text(18,94+i*30,label)));
  let height = 212;
  if (fitness) {
    body.push(text(819,192,range,13,'#aec4d3',500,'end'));
    let x = 20, y = 217;
    for (const sport of sports.filter(s => used.has(s))) {
      const width = 32 + sport.length * 7.3;
      if (x + width > 834) { x = 20; y += 22; }
      body.push(square(x,y-11,workoutColors[sport]), text(x+18,y,sport,13,'#d7e5ef'));
      x += width;
    }
    height = used.size ? y + 19 : height;
  } else {
    const source = work.size || data.bitbucketRefreshedAt ? 'GitHub + Bitbucket' : 'GitHub';
    body.push(text(20,192,source + '   ·   ' + range), text(665,192,'Less'), text(785,192,'More'));
    colors.forEach((color,i)=>body.push(square(705+i*15,181,color)));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="${height}" viewBox="0 0 840 ${height}" font-family="Arial, sans-serif">
    <title>${titles[metric]} · ${summary} · ${range}</title>
    <defs><clipPath id="tile"><rect width="12" height="12" rx="2"/></clipPath></defs>
    <rect width="840" height="${height}" rx="10" fill="#081b30"/>
    ${body.join('')}
  </svg>`;
}
