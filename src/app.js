import {dateKey, gradeCard, interleave, logAnswer, openMistakes, readProgress, reviewCards, saveProgress, shuffled, validateProgress} from './model.js';
import {action, esc, icon, link, shell} from './view.js';
import {intro, introDuration} from './intro.js';
import {banks, cardsPage, cramPage, errorsPage, mapPage, notFound, planPage, quizPage, sourcesPage, today, unitPage} from './pages.js';
import {changeWindow} from './visual.js';
import {studyView} from './practice.js';
import {startSnow} from './snow.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const systemTheme = matchMedia('(prefers-color-scheme: light)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const introVersion = 4;
let state = readProgress();
let data;
let flow;
let ticker;
let introTimer;
let restoreFocus;
let stopSnow = () => {};
let stopIntroSnow = () => {};
let storageAlerted = false;

function seededRandom(text) {
  let seed = [...text].reduce((sum, char) => Math.imul(sum ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function load(name) {
  const response = await fetch(`./content/${name}.json`);
  if (!response.ok) throw new Error(`${name} (${response.status})`);
  return response.json();
}

async function boot() {
  const [sources, groupA, groupB, past, style, gift, cardOptions, predictions] = await Promise.all(
    ['sources','lessons-a','lessons-b','past','exam-style','gift','card-options','predict'].map(load)
  );
  const units = [...groupB, ...groupA];
  const concepts = units.flatMap(unit => unit.concepts.map(concept => ({...concept, unit:unit.id})));
  const cards = concepts.flatMap(concept => concept.recall.map((card, index) => {
    const id = `${concept.id}-${index + 1}`;
    const options = cardOptions[id] ?? [];
    const order = shuffled([card.a, ...options], seededRandom(id));
    const retry = {
      id:'recall-' + id, unit:concept.unit, concept:concept.id, stem:card.q, choices:order, answer:order.indexOf(card.a),
      explanation:card.a, source:concept.source, sourceType:'recall-card'
    };
    return {...card, id, options, retry, concept:concept.id, unit:concept.unit};
  }));
  const checks = concepts.map(concept => ({...concept.check, id:`check-${concept.id}`, concept:concept.id, unit:concept.unit, source:concept.source, sourceType:'lesson'}));
  const bank = [...past, ...style, ...gift];
  data = {
    units, concepts, cards, predictions, sources, banks:{past, style, gift}, bank,
    byConcept:Object.fromEntries(concepts.map(item => [item.id, item])),
    byUnit:Object.fromEntries(units.map(item => [item.id, item])),
    byQuestion:Object.fromEntries([...bank, ...checks, ...cards.map(card => card.retry)].map(item => [item.id, item]))
  };
  render(false);
  if (state.introVersion !== introVersion && /^(today)?$/.test(currentRoute()[0])) showIntro();
}

function persist() {
  if (!saveProgress(state) && !storageAlerted) {
    storageAlerted = true;
    toast('Bu tarayıcı yerel kayda izin vermiyor. İlerlemeni ayarlardan indirebilirsin.');
  }
}

function toast(text) {
  const note = document.createElement('div');
  note.className = 'toast';
  note.setAttribute('role', 'status');
  note.textContent = text;
  document.body.append(note);
  setTimeout(() => note.remove(), 5200);
}

function theme() {
  return state.theme === 'system' ? systemTheme.matches ? 'light' : 'dark' : state.theme;
}

function currentRoute() {
  return location.hash.replace(/^#\/?/, '').split('/').map(part => {
    try { return decodeURIComponent(part); } catch { return ''; }
  });
}

function go(path) {
  if (location.hash === '#' + path) render();
  else location.hash = path;
}

function render(focus = true) {
  if (!data) return;
  clearInterval(ticker);
  stopSnow();
  let [route, first, second] = currentRoute();
  const playIntro = route === 'yilbasi';
  route = playIntro ? 'today' : route || 'today';
  if (route === 'session' && !flow) route = 'today';
  const unit = first && Object.hasOwn(data.byUnit, first) ? data.byUnit[first] : undefined;
  const concept = route === 'unit' ? unit?.concepts.find(item => item.id === second) ?? unit?.concepts[0] : undefined;
  if (concept && state.recent !== concept.id) {
    state.recent = concept.id;
    state.visits[concept.id] = Date.now();
    persist();
  }
  const pages = {
    today:() => today(data, state),
    map:() => mapPage(data, state),
    unit:() => unitPage(data, state, unit, concept && {...concept, unit:unit.id}),
    quiz:() => quizPage(data, first, second),
    cards:() => cardsPage(data, state, first),
    errors:() => errorsPage(data, state),
    plan:() => planPage(data, state),
    sources:() => sourcesPage(data),
    cram:() => cramPage(data),
    session:() => studyView(flow, data)
  };
  document.documentElement.dataset.theme = theme();
  const main = Object.hasOwn(pages, route) ? pages[route]() : notFound();
  const badge = openMistakes(state).filter(id => data.byQuestion[id]).length;
  app.innerHTML = shell(route, main, badge);
  if (route === 'today' && state.snow !== false) {
    const canvas = document.createElement('canvas');
    canvas.className = 'snowfall';
    canvas.setAttribute('aria-hidden', 'true');
    app.querySelector('.frame').prepend(canvas);
    stopSnow = startSnow(canvas);
  }
  const heading = app.querySelector('h1');
  document.title = route === 'today' ? 'Last Christmas in Radyoloji' : `${heading?.textContent?.trim() || 'Çalışma'} · Radyoloji`;
  if (focus) {
    (document.querySelector('#step-title') ?? document.querySelector('#main'))?.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  if (playIntro) showIntro();
  if (route === 'session' && flow?.deadline && flow.index < flow.steps.length) {
    refreshTimer();
    ticker = setInterval(refreshTimer, 500);
  }
}

/* ---------- Oturumlar ---------- */

function stepCard(card) {
  const choices = shuffled([{text:card.a, right:true}, ...card.options.map(text => ({text, right:false}))]);
  return {kind:'card', card, choices};
}
const stepQuestion = question => ({kind:'question', question});

function start(title, kind, steps, from, seconds = 0) {
  if (!steps.length) return;
  flow = {title, kind, steps, from, index:0, selected:null, feedback:false, revealed:false, answers:[], cardResults:[], started:Date.now(), deadline:seconds ? Date.now() + seconds * 1000 : 0, expired:false};
  go('session');
}

function resetStep() {
  Object.assign(flow, {selected:null, feedback:false, revealed:false});
}

function advance() {
  flow.index++;
  resetStep();
  if (flow.index >= flow.steps.length) finish();
  else render();
}

function finish() {
  if (!flow || flow.closed) return;
  flow.closed = true;
  const answered = flow.answers.length + flow.cardResults.length;
  if (answered) state.sessions.push({at:Date.now(), minutes:Math.max(1, Math.round((Date.now() - flow.started) / 60000))});
  persist();
  if (!answered || flow.kind === 'check') {
    const back = flow.from;
    flow = null;
    go(back);
    return;
  }
  flow.index = flow.steps.length;
  render();
}

function beginCards(unit, extra = false) {
  const pool = data.cards.filter(card => !unit || card.unit === unit);
  const {due, fresh} = reviewCards(pool, state);
  const queue = extra ? shuffled(pool.filter(card => !state.flags[card.id])) : [...due, ...shuffled(fresh)];
  start(extra ? 'Karışık tekrar' : 'Tekrar kartları', 'cards', queue.slice(0, state.goal).map(stepCard), `cards${unit ? '/' + unit : ''}`);
}

function beginQuiz(key, unit) {
  const pool = Object.hasOwn(data.banks, key) ? data.banks[key] : data.bank;
  const questions = pool.filter(item => !unit || item.unit === unit);
  const queue = key === 'gift' ? questions : interleave(questions);
  start(banks[key]?.label ?? 'Karışık sorular', 'quiz', queue.map(stepQuestion), `quiz/${key}${unit ? '/' + unit : ''}`);
}

function beginExam(unit) {
  const questions = data.banks.past.filter(item => !unit || item.unit === unit);
  const queue = interleave(questions).slice(0, 20);
  start('Deneme sınavı', 'exam', queue.map(stepQuestion), `quiz/past${unit ? '/' + unit : ''}`, queue.length * 60);
}

function refreshTimer() {
  if (!flow?.deadline) return;
  const remaining = Math.max(0, Math.ceil((flow.deadline - Date.now()) / 1000));
  const text = document.querySelector('#timer');
  if (text) {
    text.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
    text.classList.toggle('is-low', remaining <= 60);
  }
  if (!remaining) {
    flow.expired = true;
    finish();
  }
}

function pickQuestion(index) {
  const item = flow?.steps[flow.index];
  if (item?.kind !== 'question' || flow.feedback) return;
  if (!Number.isInteger(index) || index < 0 || index >= item.question.choices.length) return;
  if (flow.deadline) {
    if (Date.now() >= flow.deadline) { refreshTimer(); return; }
    flow.selected = index;
    render(false);
    document.querySelector('[data-next]')?.focus({preventScroll:true});
    return;
  }
  flow.selected = index;
  const question = item.question;
  const right = logAnswer(state, question, index);
  if (right && question.sourceType === 'lesson') state.mastered[question.concept] = Date.now();
  flow.answers.push({question, choice:index});
  flow.feedback = true;
  persist();
  render(false);
  document.querySelector('.feedback')?.scrollIntoView({block:'nearest', behavior:reducedMotion.matches ? 'auto' : 'smooth'});
  document.querySelector('[data-next]')?.focus({preventScroll:true});
}

function examNext(skip = false) {
  const item = flow?.steps[flow.index];
  if (item?.kind !== 'question' || !flow.deadline) return;
  if (!skip && flow.selected === null) return;
  const choice = skip ? null : flow.selected;
  if (choice !== null) logAnswer(state, item.question, choice);
  flow.answers.push({question:item.question, choice});
  persist();
  advance();
}

function pickCard(index) {
  const item = flow?.steps[flow.index];
  if (item?.kind !== 'card' || flow.revealed) return;
  const choice = item.choices[index];
  if (!choice) return;
  flow.revealed = true;
  const right = choice.right;
  const card = item.card;
  state.cards[card.id] = {...gradeCard(state.cards[card.id], right), reviewed:dateKey()};
  const retry = card.retry;
  logAnswer(state, retry, right ? retry.answer : -1);
  flow.cardResults.push({card, right});
  persist();

  const flip = document.querySelector('#flip');
  if (!flip) { render(false); return; }
  flip.querySelectorAll('.option').forEach((button, position) => {
    button.setAttribute('aria-disabled', 'true');
    if (item.choices[position].right) button.classList.add('is-right');
    else if (position === index) button.classList.add('is-wrong');
    else button.classList.add('is-dim');
  });
  const verdict = flip.querySelector('[data-verdict]');
  verdict.className = `verdict ${right ? 'good' : 'miss'}`;
  verdict.innerHTML = right ? `${icon('check',22)}<strong>Doğru!</strong>${'<i class="spark"></i>'.repeat(5)}` : `${icon('close',22)}<strong>Bu sefer olmadı</strong>`;
  if (!right) {
    flip.querySelector('[data-picked]').textContent = choice.text;
    flip.querySelector('[data-picked-box]').hidden = false;
  }
  const bar = document.querySelector('.study-bar i');
  if (bar) bar.style.width = `${((flow.index + 1) / flow.steps.length * 100).toFixed(1)}%`;
  const front = flip.querySelector('.front');
  const back = flip.querySelector('.back');
  setTimeout(() => {
    flip.classList.add('is-flipped');
    front.setAttribute('aria-hidden', 'true');
    front.inert = true;
    back.removeAttribute('aria-hidden');
    back.inert = false;
    setTimeout(() => back.querySelector('[data-action="next-card"]')?.focus({preventScroll:true}), reducedMotion.matches ? 0 : 420);
  }, reducedMotion.matches ? 0 : right ? 380 : 650);
}

/* ---------- Açılış ---------- */

function stopIntro(modal) {
  clearTimeout(introTimer);
  modal.querySelector('audio').pause();
  stopIntroSnow();
}

function removeIntro(modal) {
  if (modal.open) modal.close();
  modal.remove();
}

function closeIntro() {
  const modal = document.querySelector('#intro[open]:not(.is-leaving)');
  if (!modal) return;
  stopIntro(modal);
  modal.classList.add('is-leaving');
  setTimeout(() => removeIntro(modal), reducedMotion.matches ? 0 : 420);
  state.intro = true;
  state.introVersion = introVersion;
  persist();
  if (currentRoute()[0] === 'yilbasi') go('today');
}

function showIntro() {
  if (document.querySelector('#intro')) return;
  document.body.insertAdjacentHTML('beforeend', intro());
  const modal = document.querySelector('#intro');
  modal.addEventListener('cancel', event => { event.preventDefault(); closeIntro(); });
  modal.showModal();
  stopIntroSnow = startSnow(modal.querySelector('.xr-snow'));
  introTimer = setTimeout(closeIntro, reducedMotion.matches ? 2600 : introDuration);
  const audio = modal.querySelector('audio');
  const active = () => modal.open && !modal.classList.contains('is-leaving');
  audio.play().then(() => {
    if (!active() || !reducedMotion.matches || !Number.isFinite(audio.duration)) return;
    modal.classList.add('is-listening');
    clearTimeout(introTimer);
    introTimer = setTimeout(closeIntro, Math.max(2600, audio.duration * 1000 + 250));
  }).catch(error => {
    if (error.name === 'NotAllowedError' && active()) modal.querySelector('[data-action="play-intro-audio"]').hidden = false;
  });
}

function restartIntroWithAudio() {
  const modal = document.querySelector('#intro[open]:not(.is-leaving)');
  if (!modal) return;
  stopIntro(modal);
  removeIntro(modal);
  showIntro();
}

function replayIntro() {
  dialog.close();
  go('yilbasi');
  showIntro();
}

/* ---------- Diyaloglar ---------- */

function showDialog(title, html, wide = false) {
  restoreFocus = document.activeElement;
  dialog.classList.toggle('is-wide', wide);
  dialog.innerHTML = `<div class="dialog-head"><h2>${esc(title)}</h2><button type="button" class="icon-button" data-action="close-dialog" aria-label="Kapat">${icon('close')}</button></div><div class="dialog-body">${html}</div>`;
  if (!dialog.open) dialog.showModal();
}

function settings() {
  const themes = [['dark','Koyu'],['light','Açık'],['system','Sistem']];
  showDialog('Ayarlar', `<form data-form="settings" class="settings-form">
      <fieldset class="segmented"><legend>Tema</legend><div class="seg-track">${themes.map(([value, label]) => `<label><input type="radio" name="theme" value="${value}" ${value === state.theme ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>
      <label class="switch"><input type="checkbox" name="snow" ${state.snow !== false ? 'checked' : ''}><span class="switch-track" aria-hidden="true"></span><span>Ana sayfada kar yağsın</span></label>
      <div class="field"><label for="settings-goal">Bir kart oturumunda</label><select id="settings-goal" name="goal">${[10,15,20,30].map(value => `<option value="${value}" ${state.goal === value ? 'selected' : ''}>${value} kart</option>`).join('')}</select></div>
      <button class="button primary" type="submit">Kaydet</button>
    </form>
    <div class="dialog-section">
      <h3>Diğer sayfalar</h3>
      <div class="dialog-links">${link('plan','Sınav planı','text-link','calendar')}${link('cram','Son tekrar föyü','text-link','print')}${link('sources','Kaynaklar','text-link','file')}${action('replay-intro','Yılbaşı açılışını oynat','text-link','star')}</div>
    </div>
    <div class="dialog-section">
      <h3>İlerleme</h3>
      <p class="note">İlerlemen yalnız bu tarayıcıda saklanır. Başka bir cihaza taşımak için dosya olarak indir.</p>
      <div class="dialog-links">${action('export','İlerlemeyi indir','text-link','download')}<label class="text-link file-label" for="import">${icon('upload',18)}<span>İlerleme dosyası yükle</span></label><input id="import" class="sr-only" type="file" accept=".json,application/json" data-change="import"></div>
      <p id="import-note" class="note" role="status"></p>
    </div>
    <details class="shortcuts"><summary>Klavye kısayolları</summary><dl><div><dt>Ctrl + K</dt><dd>Konularda ara</dd></div><div><dt>1–4 veya A–D</dt><dd>Seçenek seç</dd></div><div><dt>Enter</dt><dd>Sıradaki karta veya soruya geç</dd></div></dl></details>`);
}

function findDialog() {
  showDialog('Konularda ara', `<label class="sr-only" for="search">Kavram veya ünite</label><div class="search-field">${icon('search',18)}<input id="search" type="search" placeholder="Örneğin pnömotoraks, kontrast, Doppler" autocomplete="off"></div><div id="search-results" class="search-results" aria-live="polite"></div>`);
  document.querySelector('#search')?.focus();
  search('');
}

function search(query) {
  const needle = query.toLocaleLowerCase('tr').trim();
  const matches = needle ? data.concepts.filter(item => `${item.title} ${item.hook} ${item.summary} ${data.byUnit[item.unit].title}`.toLocaleLowerCase('tr').includes(needle)) : data.concepts.slice(0, 8);
  const list = document.querySelector('#search-results');
  if (list) list.innerHTML = matches.length ? matches.slice(0, 12).map(item => `<a href="#unit/${esc(item.unit)}/${esc(item.id)}"><strong>${esc(item.title)}</strong><small>${esc(data.byUnit[item.unit].title)}</small></a>`).join('') : '<p class="note">Bu aramayla eşleşen kavram yok. Daha kısa bir kelime dene.</p>';
}

function exportProgress() {
  const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {href:url, download:`radyoloji-ilerleme-${dateKey()}.json`});
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importProgress(file) {
  if (!file) return;
  const note = document.querySelector('#import-note');
  try {
    if (file.size > 8_000_000) throw new Error('size');
    const parsed = JSON.parse(await file.text());
    if (!validateProgress(parsed)) throw new Error('schema');
    showDialog('İlerlemeyi yükle', `<p>Bu dosya, tarayıcıdaki mevcut ilerlemenin yerini alacak.</p><div class="button-row">${action('close-dialog','Vazgeç')}<button class="button primary" id="confirm-import" type="button">İlerlemeyi yükle</button></div>`);
    document.querySelector('#confirm-import').addEventListener('click', () => {
      state = {...state, ...parsed};
      persist();
      dialog.close();
      render();
      toast('İlerleme yüklendi.');
    }, {once:true});
  } catch {
    if (note) note.textContent = 'Bu dosya geçerli bir ilerleme kaydı değil. Ayarlardan indirdiğin .json dosyasını seç.';
  }
}

/* ---------- Olaylar ---------- */

const actions = {
  'start-cards':el => beginCards(el.dataset.value),
  'extra-cards':el => beginCards(el.dataset.value, true),
  'start-quiz':el => beginQuiz(el.dataset.bank, el.dataset.unit),
  'start-exam':el => beginExam(el.dataset.unit),
  'start-errors':() => {
    const questions = openMistakes(state).map(id => data.byQuestion[id]).filter(Boolean);
    start('Hata defteri', 'errors', questions.map(stepQuestion), 'errors');
  },
  'concept-check':el => start('Konu kontrolü', 'check', [stepQuestion(data.byQuestion['check-' + el.dataset.value])], location.hash.slice(1)),
  'unit-check':el => start('Ünite testi', 'quiz', data.byUnit[el.dataset.value].concepts.map(item => stepQuestion(data.byQuestion['check-' + item.id])), location.hash.slice(1)),
  'close-intro':closeIntro,
  'play-intro-audio':restartIntroWithAudio,
  'replay-intro':replayIntro,
  'end-flow':finish,
  'advance':advance,
  'pick':el => pickQuestion(Number(el.dataset.value)),
  'exam-next':() => examNext(false),
  'skip-question':() => examNext(true),
  'pick-card':el => pickCard(Number(el.dataset.value)),
  'next-card':() => { if (flow?.revealed) advance(); },
  'suspend-card':() => {
    const item = flow?.steps[flow.index];
    if (item?.kind !== 'card') return;
    state.flags[item.card.id] = true;
    persist();
    toast('Kart artık tekrarlarda görünmeyecek.');
    advance();
  },
  'settings':settings,
  'search':findDialog,
  'export':exportProgress,
  'close-dialog':() => dialog.close(),
  'print':() => window.print()
};

document.addEventListener('click', event => {
  if (!data || !(event.target instanceof Element)) return;
  const target = event.target.closest('[data-action]');
  if (target && !target.disabled && target.getAttribute('aria-disabled') !== 'true' && Object.hasOwn(actions, target.dataset.action)) actions[target.dataset.action](target);
  if (event.target.closest('#dialog a[href^="#"]')) dialog.close();
  if (event.target.closest('a[data-skip]')) { event.preventDefault(); document.querySelector('#main')?.focus(); }
});

document.addEventListener('submit', event => {
  const form = event.target;
  if (!data || !form.dataset.form) return;
  event.preventDefault();
  const fields = new FormData(form);
  if (form.dataset.form === 'plan') { state.examDate = fields.get('examDate'); persist(); render(); }
  if (form.dataset.form === 'settings') {
    state.theme = fields.get('theme') ?? state.theme;
    state.goal = Number(fields.get('goal')) || 15;
    state.snow = fields.has('snow');
    persist();
    dialog.close();
    render(false);
  }
});

document.addEventListener('input', event => { if (event.target.id === 'search') search(event.target.value); });
document.addEventListener('change', event => {
  const {dataset, value, files} = event.target;
  if (Object.hasOwn(dataset, 'window')) changeWindow(value);
  if (dataset.change === 'card-unit') go('cards' + (value ? '/' + value : ''));
  if (dataset.change === 'quiz-unit') go('quiz/' + dataset.bank + (value ? '/' + value : ''));
  if (dataset.change === 'import') importProgress(files?.[0]);
});

document.addEventListener('keydown', event => {
  if (!data || document.querySelector('#intro[open]')) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    findDialog();
    return;
  }
  if (dialog.open || event.target.closest('textarea,input,select,[contenteditable]') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (currentRoute()[0] !== 'session' || !flow) return;
  const item = flow.steps[flow.index];
  if (!item) return;
  const key = event.key.toLowerCase();
  const choice = /^[1-6]$/.test(key) ? Number(key) - 1 : 'abcdef'.indexOf(key.length === 1 ? key : '-');
  if (choice >= 0) {
    event.preventDefault();
    if (item.kind === 'card') pickCard(choice);
    else pickQuestion(choice);
    return;
  }
  if (key === 'enter' && !event.target.closest('button,a')) {
    if (item.kind === 'card' && flow.revealed) { event.preventDefault(); advance(); }
    else if (item.kind === 'question' && flow.feedback && !flow.deadline) { event.preventDefault(); advance(); }
    else if (item.kind === 'question' && flow.deadline && flow.selected !== null) { event.preventDefault(); examNext(false); }
  }
});

dialog.addEventListener('close', () => restoreFocus?.isConnected && restoreFocus.focus());
window.addEventListener('hashchange', () => {
  const [route] = currentRoute();
  if (route !== 'yilbasi') {
    const modal = document.querySelector('#intro[open]:not(.is-leaving)');
    if (modal) {
      stopIntro(modal);
      removeIntro(modal);
    }
  }
  if (route !== 'session' && flow && !flow.closed) flow = null;
  render();
});
systemTheme.addEventListener('change', () => { if (state.theme === 'system') render(false); });

boot().catch(error => {
  console.error(error);
  app.innerHTML = `<main id="main" class="boot"><h1>Çalışma seti yüklenemedi</h1><p>Sayfayı yenile. Dosyaları bilgisayarında açıyorsan klasörü bir HTTP sunucusu üzerinden çalıştır.</p></main>`;
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
