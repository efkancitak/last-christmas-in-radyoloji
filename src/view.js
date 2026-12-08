export function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

const paths = {
  home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  book:'M12 5.5C10 3.8 7 3.5 3 3.5v15c4 0 7 .3 9 2 2-1.7 5-2 9-2v-15c-4 0-7 .3-9 2zM12 5.5v15',
  quiz:'M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M8.5 13.5l2.4 2.4 4.6-4.8',
  cards:'M8 3.5h11a1 1 0 0 1 1 1V16M4.5 7h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM7 12h6M7 15.5h4',
  errors:'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9.5 9.5l5 5M14.5 9.5l-5 5',
  gift:'M3.5 9h17v4h-17zM5 13v8h14v-8M12 9v12m0-12H8.2a2.6 2.6 0 1 1 2.6-2.6L12 9zm0 0h3.8a2.6 2.6 0 1 0-2.6-2.6L12 9z',
  star:'M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.5l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  search:'M20 20l-4.6-4.6M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z',
  settings:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  close:'M6 6l12 12M18 6 6 18',
  check:'M5 12.5l4.2 4.2L19 7',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.5 2',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0z',
  chevron:'M9.5 6l6 6-6 6',
  back:'M14.5 6l-6 6 6 6',
  arrow:'M5 12h14M13 6l6 6-6 6',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  print:'M7 8V3.5h10V8M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6.5H7z',
  file:'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M9 13h6M9 16.5h4',
  calendar:'M4 6.5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10h16M8.5 3.5v4M15.5 3.5v4',
  play:'M8 5.5v13l10.5-6.5z',
  pause:'M8 5.5v13M16 5.5v13',
  flag:'M5 21V4.5M5 4.5h11.5l-2 4 2 4H5',
  shuffle:'M4 7h3.5c3 0 4 2.5 5 5s2 5 5 5H20M17.5 14.5 20 17l-2.5 2.5M4 17h3.5c1.2 0 2-.4 2.7-1M14.3 8c.7-.6 1.5-1 2.7-1H20M17.5 4.5 20 7l-2.5 2.5',
  snow:'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2',
  download:'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14',
  upload:'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14',
  spark:'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18'
};

export function icon(name, size = 20) {
  return `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name] ?? paths.star}"/></svg>`;
}

export const link = (to, label, style = 'button secondary', glyph = '', attr = '') => `<a class="${style}" href="#${esc(to)}" ${attr}>${glyph ? icon(glyph,18) : ''}<span>${esc(label)}</span></a>`;
export const action = (id, label, style = 'button secondary', glyph = '', attr = '') => `<button type="button" class="${style}" data-action="${id}" ${attr}>${glyph ? icon(glyph,18) : ''}<span>${esc(label)}</span></button>`;

export const sections = [
  {route:'map', href:'map', label:'Konular', icon:'book'},
  {route:'quiz', href:'quiz', label:'Sorular', icon:'quiz'},
  {route:'cards', href:'cards', label:'Kartlar', icon:'cards'},
  {route:'errors', href:'errors', label:'Hatalar', icon:'errors'}
];

const parentRoute = {unit:'map', cram:'map', plan:'map', sources:'map'};

export function brandMark(size = 30) {
  return `<svg class="brand-svg" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <circle cx="16" cy="18.5" r="10.5" fill="var(--red)"/>
    <path d="M9 14.5c4.5 2.4 9.5 2.4 14 0" stroke="var(--gold)" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M7 20.5c5.5 2.6 12.5 2.6 18 0" stroke="var(--gold)" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/>
    <circle cx="12.4" cy="14.6" r="2.3" fill="#fff" opacity=".55"/>
    <rect x="13" y="5.5" width="6" height="3.6" rx="1" fill="var(--gold)"/>
  </svg>`;
}

function garland() {
  const tones = ['red','gold','green','ice'];
  const bulbs = [];
  let wire = 'M0 3';
  let n = 0;
  for (let x = 0; x < 1800; x += 180) {
    wire += ` Q${x + 90} 26 ${x + 180} 3`;
    for (const t of [0.22, 0.5, 0.78]) {
      const u = 1 - t;
      const bx = u*u*x + 2*u*t*(x + 90) + t*t*(x + 180);
      const by = u*u*3 + 2*u*t*26 + t*t*3;
      bulbs.push(`<g class="bulb ${tones[n % 4]}" style="--i:${n % 7}" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${((t - .5) * -36).toFixed(1)})"><rect x="-2.2" y="-1" width="4.4" height="3.4" rx=".8" class="bulb-cap"/><ellipse cx="0" cy="7.2" rx="3.6" ry="5.4"/></g>`);
      n++;
    }
  }
  return `<svg class="garland" viewBox="0 0 1800 40" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><path d="${wire}" class="garland-wire"/>${bulbs.join('')}</svg>`;
}

const garlandMarkup = garland();

export function shell(route, content, badge = 0) {
  const active = parentRoute[route] ?? route;
  const focus = route === 'session';
  const tab = (item, cls) => `<a class="${cls}" href="#${item.href}" ${active === item.route ? 'aria-current="page"' : ''}>${icon(item.icon, cls === 'bottom-link' ? 22 : 18)}<span>${item.label}</span>${item.route === 'errors' && badge ? `<b class="count" aria-label="${badge} bekleyen">${badge}</b>` : ''}</a>`;
  return `<div class="frame route-${route}${focus ? ' is-focus' : ''}">
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="#today" ${route === 'today' ? 'aria-current="page"' : ''}>${brandMark()}<span>Last Christmas in Radyoloji</span></a>
        ${focus ? '' : `<nav class="tabs" aria-label="Bölümler">${sections.map(item => tab(item, 'tab-link')).join('')}</nav>`}
        <div class="top-actions">
          <button type="button" class="search-button" data-action="search" aria-label="Konularda ara" aria-keyshortcuts="Control+K">${icon('search',18)}<span>Ara</span><kbd>Ctrl K</kbd></button>
          <button type="button" class="icon-button" data-action="settings" aria-label="Ayarlar">${icon('settings',20)}</button>
        </div>
      </div>
      ${garlandMarkup}
    </header>
    <main id="main" tabindex="-1" class="main">${content}</main>
    ${focus ? '' : `<nav class="bottom-nav" aria-label="Bölümler">
      <a class="bottom-link" href="#today" ${route === 'today' ? 'aria-current="page"' : ''}>${icon('home',22)}<span>Ana sayfa</span></a>
      ${sections.map(item => tab(item, 'bottom-link')).join('')}
    </nav>`}
  </div>`;
}

export function pageTitle(title, description = '', aside = '') {
  return `<header class="page-head"><div><h1>${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>${aside ? `<div class="page-aside">${aside}</div>` : ''}</header>`;
}

export function sourceRefs(refs, sources) {
  if (!refs?.length) return '';
  return `<details class="source-refs"><summary>${icon('file',16)} Kaynak sayfaları (${refs.length})</summary><ul>${refs.map(ref => `<li><strong>${esc(sources[ref.file]?.title ?? ref.file)}</strong>, s. ${esc(ref.page)}<span>${esc(ref.note)}</span></li>`).join('')}</ul></details>`;
}
