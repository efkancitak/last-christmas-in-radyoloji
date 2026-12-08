import {action, esc, icon, link, sourceRefs} from './view.js';

const origins = {'past-exam':'Çıkmış soru','exam-style-ai':'Sınav tarzı','ai':'Christmas Gift','lesson':'Konu kontrolü','recall-card':'Tekrar kartı'};
const letters = ['A','B','C','D','E','F'];

export function studyView(flow, data) {
  const item = flow.steps[flow.index];
  if (!item) return result(flow, data);
  const content = item.kind === 'card' ? cardView(flow, item, data) : questionView(flow, item, data);
  const progress = ((flow.index + (flow.feedback || flow.revealed ? 1 : 0)) / flow.steps.length) * 100;
  return `<div class="study">
    <div class="study-top">
      ${action('end-flow','Bitir','button ghost compact','close')}
      <div class="study-title"><span>${esc(flow.title)}</span><strong>${flow.index + 1} / ${flow.steps.length}</strong></div>
      ${flow.deadline ? `<span class="timer" id="timer" role="timer" aria-label="Kalan süre">--:--</span>` : '<span class="study-spacer"></span>'}
    </div>
    <div class="study-bar" role="progressbar" aria-label="Oturum ilerlemesi" aria-valuemin="0" aria-valuemax="${flow.steps.length}" aria-valuenow="${flow.index}"><i style="width:${progress.toFixed(1)}%"></i></div>
    ${content}
  </div>`;
}

function cardView(flow, item, data) {
  const {card, choices} = item;
  const concept = data.byConcept[card.concept];
  const unit = data.byUnit[card.unit];
  const last = flow.index + 1 === flow.steps.length;
  return `<div class="flip" id="flip">
    <div class="flip-inner">
      <section class="face front" aria-labelledby="step-title">
        <div class="step-context">${icon('cards',16)}<span>${esc(unit.title)}</span></div>
        <h1 id="step-title" tabindex="-1">${esc(card.q)}</h1>
        <div class="options" role="group" aria-label="Seçenekler">
          ${choices.map((choice, index) => `<button type="button" class="option" data-action="pick-card" data-value="${index}" aria-keyshortcuts="${index + 1}"><span class="letter" aria-hidden="true">${letters[index]}</span><span class="option-text">${esc(choice.text)}</span><span class="option-mark" aria-hidden="true"></span></button>`).join('')}
        </div>
        <p class="hint">Bir seçeneğe dokun, kart dönsün.</p>
      </section>
      <section class="face back" aria-hidden="true" inert>
        <div class="verdict" data-verdict></div>
        <p class="back-q">${esc(card.q)}</p>
        <div class="answer-box"><small>Doğru yanıt</small><p>${esc(card.a)}</p></div>
        <div class="picked-box" data-picked-box hidden><small>Senin seçimin</small><p data-picked></p></div>
        <p class="back-hook">${icon('star',16)}<span>${esc(concept.hook)}</span></p>
        <div class="back-actions">
          ${action('next-card', last ? 'Sonucu gör' : 'Sıradaki kart', 'button primary', 'arrow', 'aria-keyshortcuts="Enter"')}
          ${link(`unit/${concept.unit}/${concept.id}`,'Kavramı aç','text-link','book')}
          ${action('suspend-card','Bu kartı bir daha gösterme','text-link quiet')}
        </div>
      </section>
    </div>
  </div>`;
}

function questionView(flow, item, data) {
  const q = item.question;
  const exam = !!flow.deadline;
  const showing = flow.feedback && !exam;
  const selected = flow.selected;
  const right = selected === q.answer;
  const origin = origins[q.sourceType] ?? origins.lesson;
  const last = flow.index + 1 === flow.steps.length;
  const nextLabel = flow.kind === 'check' && last ? 'Konuya dön' : last ? 'Sonucu gör' : 'Sıradaki soru';
  return `<section class="q-card panel ${q.sourceType === 'ai' ? 'is-gift' : ''}" aria-labelledby="step-title">
    <div class="step-context">${icon(q.sourceType === 'ai' ? 'gift' : 'quiz',16)}<span>${esc(data.byUnit[q.unit]?.title ?? '')}</span><span class="tag">${esc(origin)}${q.year ? `, ${esc(q.year)}` : ''}</span></div>
    <h1 id="step-title" tabindex="-1">${esc(q.stem)}</h1>
    <div class="options" role="group" aria-label="Seçenekler">
      ${q.choices.map((choice, index) => {
        let state = '';
        if (showing) state = index === q.answer ? ' is-right' : index === selected ? ' is-wrong' : ' is-dim';
        else if (exam && index === selected) state = ' is-selected';
        const why = showing && q.why?.[index] ? `<small class="why">${esc(q.why[index])}</small>` : '';
        const mark = showing && index === q.answer ? icon('check',18) : showing && index === selected ? icon('close',18) : '';
        return `<button type="button" class="option${state}" data-action="pick" data-value="${index}" ${showing ? 'aria-disabled="true"' : ''} aria-keyshortcuts="${index + 1}" ${exam && index === selected ? 'aria-pressed="true"' : ''}><span class="letter" aria-hidden="true">${letters[index]}</span><span class="option-text">${esc(choice)}${why}</span><span class="option-mark" aria-hidden="true">${mark}</span></button>`;
      }).join('')}
    </div>
    ${showing ? `<div class="feedback ${right ? 'good' : 'miss'}" role="status">
      ${right ? `<span class="burst" aria-hidden="true">${'<i></i>'.repeat(6)}</span>` : ''}
      <strong>${right ? 'Doğru!' : `Doğru yanıt ${letters[q.answer]} seçeneği`}</strong>
      <p>${esc(q.explanation)}</p>
      ${q.sourceType === 'past-exam' && q.confidence !== 'keyed' ? '<small>Bu çıkmış sorunun yanıtı sınav anahtarından değil, ders kaynaklarından gerekçelendirildi.</small>' : ''}
    </div>
    ${sourceRefs(q.source, data.sources)}` : ''}
    <div class="q-actions">
      ${showing ? action('advance', nextLabel, 'button primary', 'arrow', 'aria-keyshortcuts="Enter" data-next') : ''}
      ${exam ? `${action('exam-next', last ? 'Sınavı bitir' : 'Sıradaki soru', 'button primary', 'arrow', `${selected === null ? 'disabled' : ''} data-next`)}${action('skip-question','Boş bırak','button secondary')}` : ''}
      ${!showing && !exam ? '<p class="hint">Bir seçeneğe dokun, yanıtın hemen kontrol edilir.</p>' : ''}
    </div>
  </section>`;
}

function verdict(rate) {
  if (rate >= .85) return ['Çok iyi gitti', 'Bu tempoyla yeni yıla hazırsın.'];
  if (rate >= .6) return ['İyi gidiyor', 'Kaçırdıklarına bir kez daha bak, gerisi oturmuş.'];
  return ['Tekrar zamanı', 'Yanlışların hata defterine düştü. Yarın bir kez daha dene.'];
}

function result(flow, data) {
  const cardMode = flow.kind === 'cards';
  const rows = cardMode ? flow.cardResults : flow.answers.map(item => ({...item, right:item.choice === item.question.answer}));
  const answered = rows.length;
  const total = flow.deadline ? flow.steps.length : answered || flow.steps.length;
  const correct = rows.filter(item => item.right).length;
  const rate = total ? correct / total : 0;
  const [title, text] = flow.expired ? ['Süre doldu', `${answered} soruyu yanıtlayabildin. Kalanlar boş sayıldı.`] : verdict(rate);
  const missed = rows.filter(item => !item.right);
  const units = Map.groupBy(rows, item => cardMode ? item.card.unit : item.question.unit);
  const backs = {cards:['Kartlara dön','cards'], unit:['Konuya dön','book'], errors:['Hata defterine dön','errors'], quiz:['Sorulara dön','quiz']};
  const [backLabel, backIcon] = backs[flow.from.split('/')[0]] ?? backs.quiz;
  const back = link(flow.from, backLabel, 'button secondary', backIcon);
  return `<div class="results">
    <section class="result-hero panel">
      <div class="score" style="--p:${(rate * 100).toFixed(1)}" role="img" aria-label="${total} içinde ${correct} doğru"><span><strong>${correct}</strong>/${total}</span></div>
      <div><h1 tabindex="-1" id="step-title">${title}</h1><p>${text}</p></div>
    </section>
    ${units.size > 1 ? `<section class="panel"><h2>Ünitelere göre</h2><ul class="unit-scores">${Array.from(units, ([id, items]) => `<li>${link(`unit/${id}`, data.byUnit[id]?.title ?? 'Ünite', 'text-link')}<strong>${items.filter(item => item.right).length} / ${items.length}</strong></li>`).join('')}</ul></section>` : ''}
    ${missed.length ? `<section class="panel"><h2>Gözden geçir</h2>${missed.map(item => cardMode
      ? `<details class="review-item"><summary>${esc(item.card.q)}</summary><p><strong>${esc(item.card.a)}</strong></p></details>`
      : `<details class="review-item"><summary>${esc(item.question.stem)}</summary><p><strong>${letters[item.question.answer]}. ${esc(item.question.choices[item.question.answer])}</strong></p><p>${esc(item.question.explanation)}</p>${sourceRefs(item.question.source, data.sources)}</details>`).join('')}</section>` : ''}
    <div class="button-row">${link('today','Ana sayfa','button primary','home')}${back}${missed.length && !flow.from.startsWith('errors') ? link('errors','Hata defteri','button secondary','errors') : ''}</div>
  </div>`;
}
