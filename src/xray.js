// Yılbaşı ağacı. Açılışta önce röntgen filmi gibi taranır, sonra renklenir,
// ışıklar alttan yukarı yanar ve en son yıldız parlar. Ana sayfada son hali görünür.

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const f = value => Math.round(value * 10) / 10;
const CX = 200;

// Katmanlar: tepe noktası, taban, yarı genişlik, ön kenar sarkması, fırfır sayısı
const tiers = [
  {t:62, b:122, w:40, sag:7, k:3},
  {t:90, b:170, w:62, sag:9, k:4},
  {t:126, b:222, w:86, sag:11, k:5},
  {t:166, b:278, w:111, sag:13, k:6},
  {t:212, b:338, w:137, sag:15, k:7},
  {t:262, b:400, w:163, sag:17, k:8}
];

function edgeY(tier, x) {
  const u = (x - CX) / tier.w;
  return tier.b + tier.sag * (1 - u * u);
}

function tierPath(tier) {
  const {t, b, w, k} = tier;
  const right = [CX + w, b];
  const left = [CX - w, b];
  let d = `M${CX} ${t}Q${f(CX + w * 0.34)} ${f(t + (b - t) * 0.62)} ${f(right[0])} ${f(right[1])}`;
  for (let i = 0; i < k; i++) {
    const x0 = CX + w - (2 * w * i) / k;
    const x1 = CX + w - (2 * w * (i + 1)) / k;
    const xm = (x0 + x1) / 2;
    const y1 = edgeY(tier, x1);
    const dip = 7 + tier.sag * 0.45;
    d += `Q${f(xm)} ${f(edgeY(tier, xm) + dip)} ${f(x1)} ${f(y1)}`;
  }
  d += `Q${f(CX - w * 0.34)} ${f(t + (b - t) * 0.62)} ${CX} ${t}Z`;
  return d;
}

function halfWidthAt(tier, y) {
  return tier.w * Math.max(0, Math.min(1, (y - tier.t) / (tier.b - tier.t)));
}

function needles(tier, random) {
  const lines = [];
  const {t, b, w, k} = tier;
  for (let i = 0; i < k; i++) {
    const x0 = CX + w - (2 * w * i) / k;
    const x1 = CX + w - (2 * w * (i + 1)) / k;
    for (let n = 0; n < 6; n++) {
      const x = x0 + (x1 - x0) * ((n + 0.5) / 6);
      const y = edgeY(tier, x) + 6 * Math.sin(Math.PI * (n + 0.5) / 6);
      const out = Math.sign(x - CX) || 1;
      lines.push(`M${f(x - out * 2)} ${f(y - 11 - random() * 5)}L${f(x + out * (1.5 + random() * 2.5))} ${f(y + 1.5)}`);
    }
  }
  for (let row = 0; row < 3; row++) {
    const y = t + (b - t) * (0.32 + row * 0.22);
    const half = halfWidthAt(tier, y) * 0.9;
    const count = Math.max(2, Math.round(half / 9));
    for (let n = 0; n < count; n++) {
      const x = CX - half + (2 * half) * ((n + 0.5) / count) + (random() - 0.5) * 5;
      const out = Math.sign(x - CX) || 1;
      lines.push(`M${f(x)} ${f(y + random() * 4)}l${f(out * (5 + random() * 4))} ${f(6 + random() * 4)}`);
    }
  }
  return lines.join('');
}

const lightTones = ['#ffd98a', '#ff4d5a', '#3fdc8c', '#5cb8ff', '#ffb21e'];

function buildLights() {
  const rows = [
    {y:380, n:10}, {y:332, n:9}, {y:284, n:7}, {y:238, n:6}, {y:194, n:5}, {y:152, n:4}, {y:112, n:3}
  ];
  const wires = [];
  const bulbs = [];
  rows.forEach((row, index) => {
    const half = Math.max(16, (row.y - 54) * 0.47) * 0.93;
    const leftToRight = index % 2 === 0;
    const start = [CX + (leftToRight ? -half : half), row.y + 8];
    const end = [CX + (leftToRight ? half : -half), row.y - 10];
    const control = [CX, row.y + 22 + half * 0.08];
    wires.push(`M${f(start[0])} ${f(start[1])}Q${f(control[0])} ${f(control[1])} ${f(end[0])} ${f(end[1])}`);
    for (let n = 0; n < row.n; n++) {
      const s = 0.07 + 0.86 * (n / Math.max(1, row.n - 1));
      const u = 1 - s;
      bulbs.push({
        x: u*u*start[0] + 2*u*s*control[0] + s*s*end[0],
        y: u*u*start[1] + 2*u*s*control[1] + s*s*end[1]
      });
    }
  });
  return {wires, bulbs};
}

const baubles = [
  {x:173, y:150, r:7, c:'#d93a44'}, {x:228, y:198, r:7.5, c:'#f0b53c'}, {x:160, y:252, r:8, c:'#7fc8ff'},
  {x:247, y:262, r:8, c:'#d93a44'}, {x:132, y:318, r:8.5, c:'#f0b53c'}, {x:212, y:306, r:8, c:'#58c98d'},
  {x:278, y:356, r:9, c:'#f0b53c'}, {x:108, y:382, r:9, c:'#d93a44'}, {x:190, y:376, r:8.5, c:'#7fc8ff'}
];

function star(cx, cy, outer, inner) {
  return Array.from({length:10}, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    return `${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`;
  }).join(' ');
}

const random = seeded(2512);
const tierShapes = tiers.map(tier => ({d:tierPath(tier), needles:needles(tier, random)}));
const lights = buildLights();
export const lightCount = lights.bulbs.length;

export function xrayTree(prefix = 'xr', {start = 3.3, step = 0.07} = {}) {
  const id = name => `${prefix}-${name}`;
  const ordered = [...tierShapes].reverse();
  const defs = `<defs>
    ${tierShapes.map((shape, i) => `<path id="${id('tier' + i)}" d="${shape.d}"/>`).join('')}
    <linearGradient id="${id('leaf')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3e9566"/><stop offset=".55" stop-color="#1f6343"/><stop offset="1" stop-color="#0f3a27"/>
    </linearGradient>
    <linearGradient id="${id('side')}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#03140c" stop-opacity=".55"/><stop offset=".5" stop-color="#03140c" stop-opacity="0"/><stop offset="1" stop-color="#03140c" stop-opacity=".25"/>
    </linearGradient>
    <linearGradient id="${id('bark')}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3b2416"/><stop offset=".5" stop-color="#6b4429"/><stop offset="1" stop-color="#2e1b10"/>
    </linearGradient>
    <radialGradient id="${id('snow')}" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#eef7fb" stop-opacity=".42"/><stop offset=".6" stop-color="#dcebf2" stop-opacity=".16"/><stop offset="1" stop-color="#dcebf2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id('gold')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff4c2"/><stop offset=".55" stop-color="#ffcf55"/><stop offset="1" stop-color="#e59a24"/>
    </linearGradient>
    ${lightTones.map((tone, i) => `<radialGradient id="${id('glow' + i)}"><stop offset="0" stop-color="${tone}" stop-opacity=".85"/><stop offset=".3" stop-color="${tone}" stop-opacity=".32"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></radialGradient>`).join('')}
    <radialGradient id="${id('starglow')}"><stop offset="0" stop-color="#fff1b8" stop-opacity=".95"/><stop offset=".25" stop-color="#ffcf55" stop-opacity=".45"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
    <filter id="${id('soft')}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${id('shade')}" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>`;

  const xray = `<g class="t-xray" filter="url(#${id('soft')})">
    <path class="x-spine" d="M200 60V448"/>
    ${ordered.map((shape, i) => `<use href="#${id('tier' + (tierShapes.length - 1 - i))}" class="x-tier"/>`).join('')}
    ${tierShapes.map(shape => `<path class="x-needles" d="${shape.needles}"/>`).join('')}
    ${lights.wires.map(d => `<path class="x-wire" d="${d}"/>`).join('')}
    ${lights.bulbs.map(b => `<circle class="x-dot" cx="${f(b.x)}" cy="${f(b.y + 4)}" r="2.6"/>`).join('')}
    ${baubles.map(b => `<circle class="x-ball" cx="${b.x}" cy="${b.y}" r="${b.r}"/>`).join('')}
    <polygon class="x-star" points="${star(CX, 46, 18, 7.6)}"/>
    <rect class="x-box" x="96" y="420" width="56" height="42" rx="2.5"/>
    <rect class="x-box" x="240" y="406" width="76" height="56" rx="3"/>
    <text class="x-q" x="263" y="449" text-anchor="middle">?</text>
  </g>`;

  const color = `<g class="t-color">
    <ellipse cx="200" cy="454" rx="200" ry="26" fill="url(#${id('snow')})"/>
    <rect x="189" y="392" width="22" height="58" rx="3" fill="url(#${id('bark')})"/>
    ${ordered.map((shape, i) => {
      const index = tierShapes.length - 1 - i;
      return `${index < tierShapes.length - 1 ? `<use href="#${id('tier' + index)}" transform="translate(0 7)" fill="#020d08" opacity=".55" filter="url(#${id('shade')})"/>` : ''}
      <use href="#${id('tier' + index)}" fill="url(#${id('leaf')})"/>
      <use href="#${id('tier' + index)}" fill="url(#${id('side')})"/>
      <path class="c-needles" d="${shape.needles}"/>`;
    }).join('')}
    ${baubles.map(b => `<g class="c-ball"><path d="M${b.x - 1.6} ${b.y - b.r - 2.4}h3.2v3h-3.2z" fill="#d9c58a"/><circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="${b.c}"/><circle cx="${f(b.x - b.r * 0.35)}" cy="${f(b.y - b.r * 0.35)}" r="${f(b.r * 0.32)}" fill="#fff" opacity=".7"/><circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="#000" stroke-opacity=".18"/></g>`).join('')}
    <g class="c-gift c-gift-small"><rect x="96" y="420" width="56" height="42" rx="2.5" fill="#2f8a5c"/><rect x="96" y="420" width="56" height="42" rx="2.5" fill="url(#${id('side')})"/><path d="M124 420v42M96 440h56" stroke="#d93a44" stroke-width="5"/></g>
    <g class="c-gift c-gift-main">
      <rect x="240" y="406" width="76" height="56" rx="3" fill="#c9313b"/>
      <rect x="240" y="406" width="76" height="56" rx="3" fill="url(#${id('side')})"/>
      <rect x="235" y="398" width="86" height="13" rx="2.5" fill="#b02a33"/>
      <path d="M278 398v64" stroke="#ffcf55" stroke-width="6"/>
      <path d="M278 398c-8-14-24-14-20-4 3 6 14 5 20 4zm0 0c8-14 24-14 20-4-3 6-14 5-20 4z" fill="#ffcf55"/>
      <text class="c-q" x="263" y="447" text-anchor="middle">?</text>
    </g>
  </g>`;

  const wiring = `<g class="t-wire">${lights.wires.map(d => `<path d="${d}"/>`).join('')}</g>`;

  const bulbs = `<g class="t-lights">${lights.bulbs.map((b, i) => {
    const tone = i % lightTones.length;
    const delay = start + i * step;
    return `<g class="tree-light" style="--d:${delay.toFixed(2)}s;--t:${(i * 0.53 % 3).toFixed(2)}s">
      <circle class="b-glow" cx="${f(b.x)}" cy="${f(b.y + 4.5)}" r="13" fill="url(#${id('glow' + tone)})"/>
      <rect class="b-cap" x="${f(b.x - 1.8)}" y="${f(b.y - 1)}" width="3.6" height="2.8" rx=".6"/>
      <ellipse class="b-off" cx="${f(b.x)}" cy="${f(b.y + 4.5)}" rx="3.4" ry="4.4" fill="${lightTones[tone]}"/>
      <ellipse class="b-on" cx="${f(b.x)}" cy="${f(b.y + 4.5)}" rx="3.4" ry="4.4" fill="${lightTones[tone]}"/>
      <circle class="b-on b-spec" cx="${f(b.x - 1)}" cy="${f(b.y + 3)}" r=".8" fill="#fff"/>
    </g>`;
  }).join('')}</g>`;

  const top = `<g class="t-star">
    <circle class="s-glow" cx="${CX}" cy="46" r="56" fill="url(#${id('starglow')})"/>
    <path class="s-rays" d="M200 4V88M158 46H242" stroke="#fff3c4" stroke-width="1.4" stroke-linecap="round"/>
    <polygon class="s-body" points="${star(CX, 46, 18, 7.6)}" fill="url(#${id('gold')})"/>
  </g>`;

  return `<svg class="xr-tree" viewBox="0 0 400 480" aria-hidden="true" focusable="false">${defs}${xray}${color}${wiring}${bulbs}${top}</svg>`;
}
