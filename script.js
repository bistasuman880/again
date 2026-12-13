const $ = s => document.querySelector(s);
const fmt = n => Math.round(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Altimeter: reads the altitude of whatever is mid-screen ---------- */
const altEl = $('#alt');
const stops = [...document.querySelectorAll('[data-alt]')];
const sections = [...document.querySelectorAll('section[id]')];
const flags = [...document.querySelectorAll('.flag')];
let counting = false;

function altitudeNow() {
  const mid = innerHeight / 2;
  const pts = stops.map(el => {
    const r = el.getBoundingClientRect();
    const y = el.id === 'top' ? r.top + innerHeight / 2 : el.id === 'plan' ? r.top : r.top + r.height / 2;
    return [y, +el.dataset.alt];
  });
  if (mid <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y0, a0] = pts[i - 1], [y1, a1] = pts[i];
    if (mid <= y1) return y1 - y0 < 1 ? a1 : a0 + (a1 - a0) * (mid - y0) / (y1 - y0);
  }
  return pts.at(-1)[1];
}

function onScroll() {
  if (!counting) altEl.textContent = fmt(altitudeNow());
  const current = sections.filter(s => s.getBoundingClientRect().top < innerHeight * .4).at(-1);
  flags.forEach(f => f.hash === '#' + current?.id ? f.setAttribute('aria-current', 'true') : f.removeAttribute('aria-current'));
}

let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; onScroll(); });
}, { passive: true });
onScroll();

// On load, climb from the lowest point in the country to the highest.
if (!calm && scrollY < 10) {
  counting = true;
  const t0 = performance.now();
  requestAnimationFrame(function step(t) {
    const p = Math.max(0, Math.min(1, (t - t0) / 1500));
    altEl.textContent = fmt(60 + 8789 * (1 - (1 - p) ** 3));
    if (p < 1 && scrollY < 10) requestAnimationFrame(step);
    else { counting = false; onScroll(); }
  });
}

/* ---------- Treks ---------- */
const treks = [
  { name: 'Poon Hill', level: 'Easy to moderate', season: 'October to April',
    note: 'The short one. Stone steps, rhododendron forest and a sunrise over Dhaulagiri and Annapurna. A good first trek, and good with older children.',
    days: [['Ulleri', 1960], ['Ghorepani', 2870], ['Poon Hill, then Tadapani', 3210], ['Ghandruk', 2010]] },
  { name: 'Langtang Valley', level: 'Moderate', season: 'October to November or March to May',
    note: 'One of the closest big valleys to Kathmandu, and you reach it by road, with no flight. The 2015 earthquake devastated it, and its villages have since rebuilt their teahouses.',
    days: [['Lama Hotel', 2470], ['Langtang village', 3430], ['Kyanjin Gompa', 3870], ['Tserko Ri', 4990], ['Lama Hotel', 2470], ['Syabrubesi', 1500]] },
  { name: 'Annapurna Base Camp', level: 'Moderate', season: 'October to November or March to May',
    note: 'A walk into a ring of peaks, from rice terraces to glacier in six days. The upper valley is prone to avalanches after heavy snow.',
    days: [['Ulleri', 1960], ['Ghorepani', 2870], ['Tadapani', 2630], ['Chhomrong', 2170], ['Himalaya', 2920], ['Annapurna Base Camp', 4130], ['Bamboo', 2310], ['Jhinu Danda', 1780]] },
  { name: 'Annapurna Circuit', level: 'Hard', season: 'October to November or April',
    note: 'The most varied route: forest, high desert and one very big day over Thorong La. Roads now reach much of the old trail, so most walkers start higher up.',
    days: [['Dharapani', 1860], ['Chame', 2670], ['Upper Pisang', 3300], ['Manang', 3540], ['Manang, rest day', 3540], ['Yak Kharka', 4050], ['Thorong Phedi', 4525], ['Thorong La', 5416], ['Jomsom', 2720]] },
  { name: 'Everest Base Camp', level: 'Hard', season: 'October to November or March to May',
    note: 'The famous one. The walking is steady and not technical. Altitude is what makes it hard, which is why two of these days are for rest.',
    days: [['Phakding', 2610], ['Namche Bazaar', 3440], ['Namche, rest day', 3440], ['Tengboche', 3867], ['Dingboche', 4410], ['Dingboche, rest day', 4410], ['Lobuche', 4940], ['Everest Base Camp', 5364], ['Kala Patthar', 5545], ['Pangboche', 3930], ['Namche Bazaar', 3440], ['Lukla', 2860]] }
];
const high = t => t.days.reduce((m, d) => d[1] > m[1] ? d : m);
let trek = treks[4];

treks.forEach(t => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `${t.name}<span>${t.days.length} days, up to ${fmt(high(t)[1])} m</span>`;
  b.onclick = () => showTrek(t);
  t.button = b;
  $('#trekPick').append(b);
});

function showTrek(t) {
  trek = t;
  treks.forEach(x => x.button.setAttribute('aria-pressed', x === t));
  $('#trekName').textContent = t.name;
  $('#trekFacts').textContent = `${t.level}. Best from ${t.season}.`;
  $('#trekNote').textContent = t.note;
  $('#trekRows').innerHTML = t.days.map((d, i) => `<tr><td>${i + 1}</td><td>${d[0]}</td><td>${fmt(d[1])} m</td></tr>`).join('');
  drawChart();
}

function drawChart() {
  const box = $('#chart'), W = box.clientWidth, H = box.clientHeight;
  const L = 58, R = 18, T = 34, B = 34, days = trek.days, n = days.length;
  const x = i => L + (W - L - R) * i / (n - 1);
  const y = a => T + (H - T - B) * (1 - a / 6000);
  const pts = days.map((d, i) => `${x(i).toFixed(1)},${y(d[1]).toFixed(1)}`);
  const top = high(trek), tx = x(days.indexOf(top));
  const anchor = tx < W * .3 ? 'start' : tx > W * .7 ? 'end' : 'middle';
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="Altitude by day on the ${trek.name} trek, highest at ${top[0]}, ${fmt(top[1])} metres. Use the left and right arrow keys to read each day.">
    ${[0, 2000, 4000, 6000].map(a => `<line x1="${L}" x2="${W - R}" y1="${y(a)}" y2="${y(a)}" stroke="#d5dfea"/><text x="${L - 10}" y="${y(a) + 5}" text-anchor="end">${a ? fmt(a) : '0 m'}</text>`).join('')}
    <polygon points="${x(0)},${y(0)} ${pts.join(' ')} ${x(n - 1)},${y(0)}" fill="#1447a0" fill-opacity=".14"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="#1447a0" stroke-width="2" stroke-linejoin="round"/>
    ${days.map((d, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${i || W < 500 ? i + 1 : 'Day 1'}</text>`).join('')}
    <circle cx="${tx}" cy="${y(top[1])}" r="5" fill="#1447a0" stroke="#f8fbfd" stroke-width="2"/>
    <text class="peak" x="${tx}" y="${y(top[1]) - 13}" text-anchor="${anchor}">${top[0].split(',')[0]}, ${fmt(top[1])} m</text>
    <g class="cursor" visibility="hidden"><line y1="${T}" y2="${y(0)}" stroke="#10203f"/><circle r="6" fill="#10203f" stroke="#f8fbfd" stroke-width="2"/></g>
  </svg><div class="tip" hidden></div>`;

  const svg = box.firstElementChild, tip = box.lastElementChild;
  const cursor = svg.querySelector('.cursor'), peak = svg.querySelector('.peak');
  const [rule, dot] = cursor.children;
  let at = -1;
  const show = i => {
    at = i;
    const px = x(i), py = y(days[i][1]);
    cursor.setAttribute('visibility', 'visible');
    peak.setAttribute('visibility', 'hidden');
    rule.setAttribute('x1', px); rule.setAttribute('x2', px);
    dot.setAttribute('cx', px); dot.setAttribute('cy', py);
    tip.hidden = false;
    tip.innerHTML = `<strong>${fmt(days[i][1])} m</strong>Day ${i + 1}: ${days[i][0]}`;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, px - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(-30, py - tip.offsetHeight - 16) + 'px';
  };
  const hide = () => {
    at = -1;
    tip.hidden = true;
    cursor.setAttribute('visibility', 'hidden');
    peak.setAttribute('visibility', 'visible');
  };
  const point = e => {
    const px = e.clientX - box.getBoundingClientRect().left;
    show(Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1)))));
  };
  svg.onpointermove = svg.onpointerdown = point;
  svg.onpointerleave = e => { if (e.pointerType === 'mouse') hide(); };
  svg.onblur = hide;
  svg.onkeydown = e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    show(Math.max(0, Math.min(n - 1, at + step)));
  };
}
showTrek(trek);
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; drawChart(); } });

/* ---------- Months: [rating, note] for mountains, hills and plains, then festivals ---------- */
const G = 'Good', F = 'Fair', P = 'Poor';
const year = [
  ['January', [P, 'Very cold, and snow can close high passes.'], [G, 'Cold mornings, clear days, few visitors.'], [F, 'Cool, with thick morning fog.'], 'Maghe Sankranti, around 15 January.'],
  ['February', [F, 'Cold and quiet. Lower treks are fine.'], [G, 'Clear and warming up.'], [G, 'Mild and dry.'], 'Losar and Maha Shivaratri usually fall in February or March.'],
  ['March', [G, 'Warming up, with rhododendrons in bloom.'], [G, 'Warm days, some haze.'], [G, 'Cut grass makes wildlife easier to spot.'], 'Holi, usually in March.'],
  ['April', [G, 'Trekking season, with clear mornings.'], [G, 'Warm. Haze can hide the peaks.'], [F, 'Hot, but good for wildlife.'], 'Nepali New Year and Bisket Jatra in Bhaktapur, mid-April.'],
  ['May', [G, 'Everest climbing season. Afternoon cloud.'], [F, 'Hot, with thunderstorms.'], [P, 'Often close to 40°C.'], 'Buddha Jayanti, in April or May.'],
  ['June', [P, 'The monsoon arrives: cloud, mud and leeches.'], [F, 'Rain, mostly later in the day.'], [P, 'Hot and very wet.'], 'Asar 15, the rice-planting festival, at the end of June.'],
  ['July', [P, 'Heavy rain. Only rain-shadow areas such as Mustang stay fairly dry.'], [P, 'Landslides can block roads.'], [P, 'Flooding is possible.'], 'A quiet month for festivals.'],
  ['August', [P, 'Heavy rain. Mustang remains the exception.'], [P, 'Green and wet, with road delays.'], [P, 'Hot, humid and wet.'], 'Janai Purnima and Gai Jatra, usually in August.'],
  ['September', [F, 'Rain eases late in the month.'], [F, 'Showers fading, hills at their greenest.'], [F, 'Still humid. Rivers run high.'], 'Indra Jatra in Kathmandu, usually in September.'],
  ['October', [G, 'The clearest views, and the busiest trails.'], [G, 'Dry, warm and bright.'], [G, 'Warm. Tall grass hides some wildlife.'], 'Dashain, in September or October. Many businesses close for several days.'],
  ['November', [G, 'Clear and stable. Cold at night.'], [G, 'Crisp and sunny.'], [G, 'Comfortable days.'], 'Tihar, the festival of lights, then Chhath in Janakpur, in October or November.'],
  ['December', [F, 'Clear but very cold. Some lodges close.'], [G, 'Sunny days, cold nights.'], [G, 'Cool and dry, with fog later on.'], 'Yomari Punhi, the Newar rice-cake festival, usually in December.']
];
const zones = ['Mountains, above 3,000 m', 'Hills, 800 to 3,000 m', 'Plains, below 800 m'];

function showMonth(i) {
  const m = year[i];
  $('#season').innerHTML = zones.map((z, k) => `<div class="level"><span>${z}</span><strong>${m[k + 1][0]}</strong><span>${m[k + 1][1]}</span></div>`).join('')
    + `<p><b>Festivals.</b> ${m[4]}${i === 6 ? '' : ' Many dates follow the lunar calendar, so check the year you travel.'}</p>`;
}

const now = new Date().getMonth();
year.forEach((m, i) => {
  const l = document.createElement('label');
  l.innerHTML = `<input type="radio" name="month" aria-label="${m[0]}" ${i === now ? 'checked' : ''}>${m[0].slice(0, 3)}`;
  l.firstChild.onchange = () => showMonth(i);
  $('#months').append(l);
});
showMonth(now);
