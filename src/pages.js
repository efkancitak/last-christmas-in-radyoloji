import {action, esc, icon, link, pageTitle, sourceRefs} from './view.js';
import {windowExercise} from './visual.js';
import {dayMs, daysLeft, openMistakes, reviewCards} from './model.js';
import {xrayTree} from './xray.js';

export const banks = {
  past:{label:'Çıkmış sorular', short:'Çıkmış', text:'Sınav arşivinden, dosya ve sayfa bilgisiyle.', icon:'file'},
  style:{label:'Sınav tarzı', short:'Sınav tarzı', text:'Arşivdeki soru kalıplarına göre yazılmış yeni sorular.', icon:'target'},
  gift:{label:'Christmas Gift', short:'Gift', text:'Bulguyu yorumlatan ve tetkik seçimini düşündüren 20 özgün soru.', icon:'gift'}
};

const dateLabel = new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',weekday:'long'});

const done = (unit, state) => unit.concepts.filter(concept => state.mastered[concept.id]).length;

function continueLink(data, state) {
  const recent = data.byConcept[state.recent];
  if (!recent) return '';
  return `<a class="continue" href="#unit/${esc(recent.unit)}/${esc(recent.id)}">${icon('play',16)}<span>Kaldığın yerden devam et: <strong>${esc(recent.title)}</strong></span></a>`;
}

export function today(data, state) {
  const mistakes = openMistakes(state).filter(id => data.byQuestion[id]).length;
  const {due} = reviewCards(data.cards, state);
  const questionCount = data.bank.length;
  const tiles = [
    {href:'map', title:'Konular', icon:'book', tone:'green', text:'Önce mantığını kavra, sonra kısa soruyla kendini sına.', meta:`${data.units.length} ünite, ${data.concepts.length} kavram`},
    {href:'quiz', title:'Sorular', icon:'quiz', tone:'gold', text:'Çıkmış sorular, sınav tarzı sorular ve süreli deneme.', meta:`${questionCount} soru`},
    {href:'cards', title:'Tekrar kartları', icon:'cards', tone:'ice', text:'Dört seçenekli kartlarla hatırla, unutmadan tekrar et.', meta: due.length ? `${due.length} kart seni bekliyor` : `${data.cards.length} kart`},
    {href:'errors', title:'Hata defteri', icon:'errors', tone:'red', text:'Yanlış yaptığın soruları yeniden çöz.', meta: mistakes ? `${mistakes} soru bekliyor` : 'Şimdilik boş'}
  ];
  return `<section class="home" aria-labelledby="home-title">
    <div class="home-text">
      <h1 id="home-title">Last Christmas in&nbsp;Radyoloji</h1>
      <p class="home-lede">Beşinci sınıf radyoloji stajı için çalışma seti. Nereden başlamak istersin?</p>
      ${continueLink(data, state)}
      <nav class="tiles" aria-label="Çalışma bölümleri">
        ${tiles.map(tile => `<a class="tile tone-${tile.tone}" href="#${tile.href}">
          <span class="bauble" aria-hidden="true"><i></i>${icon(tile.icon, 22)}</span>
          <span class="tile-body"><strong>${tile.title}</strong><span>${tile.text}</span></span>
          <span class="tile-meta">${tile.meta}${icon('chevron',16)}</span>
        </a>`).join('')}
      </nav>
    </div>
    <a class="gift-film" href="#quiz/gift" aria-label="Christmas Gift, 20 özgün soru. Hediyeyi aç.">
      <div class="film" aria-hidden="true">
        <span class="film-text film-tl">Noel ağacı<br>PA, ayakta</span>
        <span class="film-text film-tr">25.12.2026</span>
        <span class="film-marker">R</span>
        ${xrayTree('home')}
      </div>
      <div class="gift-caption">
        <span class="gift-label"><strong>Christmas Gift</strong><span>Ağacın altında 20 özgün soru var.</span></span>
        <span class="button primary">${icon('gift',18)}<span>Hediyeyi aç</span></span>
      </div>
    </a>
  </section>`;
}

export function mapPage(data, state) {
  const groups = Map.groupBy(data.units, unit => unit.group);
  return `${pageTitle('Konular','Bir ünite seç. Her kavramda önce mantığı oku, ardından kısa kontrol sorusunu çöz.', link('cram','Son tekrar föyü','button secondary','print'))}
    ${continueLink(data, state)}
    ${Array.from(groups, ([group, units]) => `<section class="unit-group" aria-labelledby="g-${esc(units[0].id)}">
      <h2 id="g-${esc(units[0].id)}">${esc(group)}</h2>
      <ul class="unit-grid">${units.map(unit => {
        const count = done(unit, state);
        return `<li><a class="unit-card" href="#unit/${esc(unit.id)}">
          <strong>${esc(unit.title)}</strong>
          <span class="unit-foot"><span>${unit.concepts.length} kavram</span>
            <span class="dots" role="img" aria-label="${count} / ${unit.concepts.length} kavram kontrolü tamamlandı">${unit.concepts.map(concept => `<i class="${state.mastered[concept.id] ? 'on' : ''}"></i>`).join('')}</span>
          </span>
        </a></li>`;
      }).join('')}</ul>
    </section>`).join('')}`;
}

export function unitPage(data, state, unit, concept) {
  if (!unit) return notFound();
  const index = unit.concepts.findIndex(item => item.id === concept.id);
  const next = unit.concepts[index + 1];
  const prediction = data.predictions[concept.id] ?? {prompt:concept.recall[0].q, answer:concept.recall[0].a};
  const hasQuestions = data.bank.some(question => question.unit === unit.id);
  return `<div class="unit-layout">
    <aside class="unit-aside" aria-label="${esc(unit.title)}">
      ${link('map','Konular','text-link back-link','back')}
      <h1>${esc(unit.title)}</h1>
      <p>${esc(unit.intro)}</p>
      <nav aria-label="Kavramlar"><ol class="concept-list">${unit.concepts.map(item => `<li><a href="#unit/${esc(unit.id)}/${esc(item.id)}" ${item.id === concept.id ? 'aria-current="page"' : ''}>
        <span class="mark ${state.mastered[item.id] ? 'on' : ''}" aria-hidden="true">${state.mastered[item.id] ? icon('check',12) : ''}</span>
        <span>${esc(item.title)}</span>${state.mastered[item.id] ? '<span class="sr-only">, kontrol tamamlandı</span>' : ''}</a></li>`).join('')}</ol></nav>
      <div class="aside-actions">
        ${action('unit-check','Ünite testini çöz','button secondary block','target',`data-value="${esc(unit.id)}"`)}
        ${link(`cards/${unit.id}`,'Bu ünitenin kartları','text-link','cards')}
        ${hasQuestions ? link(`quiz/all/${unit.id}`,'Bu üniteden sorular','text-link','quiz') : ''}
      </div>
    </aside>
    <article class="lesson" aria-labelledby="lesson-title">
      <header class="lesson-head">
        <span class="lesson-index">Kavram ${index + 1} / ${unit.concepts.length}</span>
        <h2 id="lesson-title">${esc(concept.title)}</h2>
        <p class="hook">${icon('star',18)}<span>${esc(concept.hook)}</span></p>
      </header>
      <section class="predict" aria-labelledby="predict-title">
        <h3 id="predict-title">Önce tahmin et</h3>
        <p>${esc(prediction.prompt)}</p>
        <details><summary>Yanıtı göster</summary><p>${esc(prediction.answer)}</p></details>
      </section>
      <section class="block">
        <h3>Temel fikir</h3>
        <p class="lead">${esc(concept.summary)}</p>
      </section>
      <section class="block">
        <h3>Mantık zinciri</h3>
        <ol class="chain">${concept.logic.map(step => `<li><strong>${esc(step.label)}</strong><p>${esc(step.text)}</p></li>`).join('')}</ol>
      </section>
      <div class="more">
        <details><summary>Ayrıntıyı aç</summary><p>${esc(concept.detail)}</p></details>
        <details><summary>Bir örnek üzerinden düşün</summary><p>${esc(concept.example)}</p></details>
      </div>
      ${windowExercise(concept.id)}
      <aside class="trap"><strong>Sık karışan nokta</strong><p>${esc(concept.trap)}</p></aside>
      ${concept.contrast.length ? `<section class="block"><h3>Karşılaştır</h3><dl class="compare">${concept.contrast.map(item => `<div><dt>${esc(item.term)}</dt><dd>${esc(item.clue)}</dd></div>`).join('')}</dl></section>` : ''}
      <div class="lesson-actions">
        ${action('concept-check','Konu kontrolünü çöz','button primary','check',`data-value="${esc(concept.id)}"`)}
        ${next ? link(`unit/${unit.id}/${next.id}`,'Sonraki kavram','button secondary','arrow') : action('unit-check','Ünite testini çöz','button secondary','target',`data-value="${esc(unit.id)}"`)}
      </div>
      ${sourceRefs(concept.source, data.sources)}
    </article>
  </div>`;
}

export function quizPage(data, bank, unit) {
  const key = bank && Object.hasOwn(banks, bank) ? bank : 'all';
  const selected = unit && data.byUnit[unit] ? unit : '';
  const pool = key === 'all' ? data.bank : data.banks[key];
  const queue = selected ? pool.filter(item => item.unit === selected) : pool;
  const options = [['all','Tümü',data.bank.length,'quiz'], ...Object.entries(banks).map(([id, item]) => [id, item.label, data.banks[id].length, item.icon])];
  const pastInUnit = data.banks.past.filter(item => !selected || item.unit === selected).length;
  return `${pageTitle('Sorular', key === 'all' ? 'Bir soru seti seç. İstersen bir üniteyle sınırla.' : banks[key].text)}
    <nav class="bank-switch" aria-label="Soru seti">${options.map(([id, label, count, glyph]) => `<a href="#quiz/${id}${selected ? '/' + selected : ''}" class="bank-option ${id === 'gift' ? 'is-gift' : ''}" ${key === id ? 'aria-current="page"' : ''}>${icon(glyph, 20)}<span>${label}</span><small>${count}</small></a>`).join('')}</nav>
    <section class="panel start-panel ${key === 'gift' ? 'gift-panel' : ''}">
      <div class="field">
        <label for="quiz-unit">Ünite</label>
        <select id="quiz-unit" data-change="quiz-unit" data-bank="${esc(key)}"><option value="">Tüm üniteler</option>${data.units.filter(item => pool.some(question => question.unit === item.id)).map(item => `<option value="${esc(item.id)}" ${item.id === selected ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}</select>
      </div>
      <p class="start-count"><strong>${queue.length}</strong> soru${key === 'gift' ? ', ağacın altında seni bekliyor.' : '. Her yanıttan sonra açıklamayı görürsün.'}</p>
      <div class="button-row">
        ${queue.length ? action('start-quiz', key === 'gift' ? 'Hediyeyi aç' : 'Çözmeye başla', 'button primary', key === 'gift' ? 'gift' : 'play', `data-bank="${esc(key)}" data-unit="${esc(selected)}"`) : '<p>Bu seçimde soru yok.</p>'}
        ${key !== 'gift' && pastInUnit ? action('start-exam', `Deneme sınavı: ${Math.min(20, pastInUnit)} soru`, 'button secondary', 'clock', `data-unit="${esc(selected)}"`) : ''}
      </div>
      ${key !== 'gift' && pastInUnit ? '<p class="note">Deneme sınavında çıkmış sorular karışık gelir, her soru için bir dakika süren olur. Açıklamalar sonda gösterilir.</p>' : ''}
    </section>
    ${key === 'all' || key === 'past' ? pastFrequency(data) : ''}`;
}

function pastFrequency(data) {
  const rows = data.units.map(unit => [unit, data.banks.past.filter(item => item.unit === unit.id).length]).filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] ?? 1;
  return `<section class="panel freq" aria-labelledby="freq-title">
    <h2 id="freq-title">Arşivde en sık çıkan üniteler</h2>
    <p class="note">Çıkmış ${data.banks.past.length} sorunun ünitelere dağılımı. Bir üniteye dokunarak yalnız onun sorularını çöz.</p>
    <ul class="bars">${rows.map(([unit, count]) => `<li><a href="#quiz/past/${esc(unit.id)}"><span class="bar-label">${esc(unit.title)}</span><span class="bar" style="--w:${(count / max * 100).toFixed(1)}%"><i></i></span><strong>${count}</strong></a></li>`).join('')}</ul>
  </section>`;
}

export function cardsPage(data, state, unitId) {
  const selected = unitId && data.byUnit[unitId] ? unitId : '';
  const cards = selected ? data.cards.filter(card => card.unit === selected) : data.cards;
  const {due, fresh} = reviewCards(cards, state);
  const ready = due.length + fresh.length;
  const size = Math.min(state.goal, ready);
  const attr = `data-value="${esc(selected)}"`;
  return `${pageTitle('Tekrar kartları','Her kartta dört seçenek var. Doğru bildiğin kart daha seyrek, yanlış bildiğin kart kısa süre sonra yeniden gelir.')}
    <section class="panel start-panel">
      <div class="field">
        <label for="card-unit">Ünite</label>
        <select id="card-unit" data-change="card-unit"><option value="">Tüm üniteler</option>${data.units.map(unit => `<option value="${esc(unit.id)}" ${selected === unit.id ? 'selected' : ''}>${esc(unit.title)}</option>`).join('')}</select>
      </div>
      <div class="pills"><span class="pill">${icon('clock',16)} Sırası gelen <strong>${due.length}</strong></span><span class="pill">${icon('star',16)} Yeni <strong>${fresh.length}</strong></span><span class="pill">${icon('cards',16)} Toplam <strong>${cards.length}</strong></span></div>
      <div class="button-row">
        ${ready ? action('start-cards', `${size} kart çalış`, 'button primary', 'play', attr) : ''}
        ${action('extra-cards', 'Karışık tekrar', ready ? 'button secondary' : 'button primary', 'shuffle', attr)}
      </div>
      ${ready ? '' : '<p class="note">Bu seçimde sırası gelen kart kalmadı. Karışık tekrarla istediğin kadar çalışabilirsin.</p>'}
    </section>
    <section class="how">
      <h2>Nasıl çalışır?</h2>
      <ol class="how-steps">
        <li><strong>Seç</strong><p>Soruyu oku ve dört seçenekten birini seç.</p></li>
        <li><strong>Çevir</strong><p>Kart döner, doğru yanıtı ve kısa açıklamayı gösterir.</p></li>
        <li><strong>Tekrarla</strong><p>Yanlış bildiğin kart hata defterine de düşer ve yakında yeniden gelir.</p></li>
      </ol>
    </section>`;
}

export function errorsPage(data, state) {
  const errors = openMistakes(state).map(id => data.byQuestion[id]).filter(Boolean);
  const recovered = Object.values(state.mistakes).filter(item => item.days.length >= 2).length;
  if (!errors.length) return `${pageTitle('Hata defteri')}
    <section class="empty">
      ${icon('star',34)}
      <h2>Defterin boş</h2>
      <p>${recovered ? `${recovered} soruyu iki farklı günde doğru çözüp defterden çıkardın.` : 'Yanlış yanıtladığın sorular ve kartlar burada birikir.'} Soru çözdükçe burası seni yönlendirecek.</p>
      ${link('quiz','Soru çöz','button primary','play')}
    </section>`;
  return `${pageTitle('Hata defteri','Bir soru, iki farklı günde doğru çözüldüğünde defterden çıkar.', action('start-errors',`${errors.length} soruyu yeniden çöz`,'button primary','play'))}
    <ul class="error-list">${errors.map(question => {
      const days = state.mistakes[question.id].days.length;
      return `<li class="panel">
        <div class="error-meta"><span>${esc(data.byUnit[question.unit]?.title ?? '')}</span><span class="day-dots"><small>${days} / 2 gün</small><i class="${days > 0 ? 'on' : ''}" aria-hidden="true"></i><i class="${days > 1 ? 'on' : ''}" aria-hidden="true"></i></span></div>
        <p class="error-stem">${esc(question.stem)}</p>
        <details><summary>Doğru yanıtı ve açıklamayı göster</summary><p><strong>${esc(question.choices[question.answer])}</strong></p><p>${esc(question.explanation)}</p></details>
      </li>`;
    }).join('')}</ul>`;
}

export function planPage(data, state) {
  const remaining = daysLeft(state.examDate);
  const topics = data.units.filter(unit => done(unit, state) < unit.concepts.length).sort((a, b) => {
    const weight = item => state.attempts.filter(attempt => attempt.unit === item.id && !attempt.right).length;
    return weight(b) - weight(a);
  });
  const numDays = remaining === null || remaining < 0 ? 0 : Math.max(1, Math.min(remaining, 14));
  const perDay = numDays ? Math.ceil(topics.length / numDays) : 0;
  return `${link('map','Konular','text-link back-link','back')}${pageTitle('Sınav planı','Sınav tarihini gir. Henüz kontrolünü bitirmediğin üniteler, en çok yanlış yaptıkların önde olacak şekilde günlere dağıtılır.')}
    <section class="panel start-panel"><form class="plan-form" data-form="plan"><div class="field"><label for="exam-date">Sınav tarihi</label><input id="exam-date" name="examDate" type="date" value="${esc(state.examDate)}" required></div><button class="button primary" type="submit">Planı oluştur</button></form>
    ${remaining !== null ? `<p class="start-count">${remaining === 0 ? 'Sınav bugün. Başarılar!' : remaining > 0 ? `Sınava <strong>${remaining}</strong> gün kaldı.` : 'Sınav tarihi geçti.'}</p>` : ''}</section>
    ${numDays ? `<ol class="plan-days">${Array.from({length:numDays}, (_, index) => {
      const chunk = perDay ? topics.slice(index * perDay, (index + 1) * perDay) : [];
      return `<li class="panel"><h2>${esc(dateLabel.format(new Date(Date.now() + index * dayMs)))}</h2>${chunk.length ? `<ul>${chunk.map(unit => `<li>${link(`unit/${unit.id}`, unit.title, 'text-link')}</li>`).join('')}</ul>` : `<p>${link('quiz','Karışık soru çöz','text-link')}</p>`}<p class="note">Günün sonunda sırası gelen kartları ve hata defterini aç.</p></li>`;
    }).join('')}</ol>` : ''}`;
}

export function cramPage(data) {
  return `${link('map','Konular','text-link back-link','back')}${pageTitle('Son tekrar föyü','Her kavramın tek cümlelik kancası. Okurken mantığını sesli açıklamaya çalış.', action('print','Yazdır','button secondary','print'))}
    <div class="cram">${data.units.map(unit => `<section><h2>${esc(unit.title)}</h2><ul>${unit.concepts.map(item => `<li><strong>${esc(item.title)}.</strong> ${esc(item.hook)}</li>`).join('')}</ul></section>`).join('')}</div>`;
}

export function sourcesPage(data) {
  const references = new Set([...data.concepts, ...data.bank].flatMap(item => item.source.map(ref => ref.file)));
  return `${pageTitle('Kaynaklar','Kavram ve sorulardaki sayfa numaraları PDF sayfalarını gösterir.')}
    <ul class="source-list panel">${Object.entries(data.sources).map(([id, item]) => `<li><div><strong>${esc(item.title)}</strong><small>${item.kind === 'exam' ? 'Sınav arşivi' : 'Ders materyali'}, ${item.pages} sayfa</small></div><span>${references.has(id) ? 'Atıf var' : 'Envanterde'}</span></li>`).join('')}</ul>`;
}

export function notFound() {
  return `${pageTitle('Bu sayfa bulunamadı','Bağlantı eski olabilir.')}${link('today','Ana sayfaya dön','button primary','home')}`;
}
