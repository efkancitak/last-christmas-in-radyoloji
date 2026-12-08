import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {dateKey, dayMs, daysLeft, gradeCard, interleave, logAnswer, openMistakes, readProgress, reviewCards, schedule, validateProgress} from '../src/model.js';

const read = name => JSON.parse(readFileSync(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
const units = [...read('lessons-a'),...read('lessons-b')];
const sources = read('sources');
const bank = [...read('past'),...read('exam-style'),...read('gift')];

const text = value => typeof value === 'string' && value.trim().length > 0;
const distinctIds = items => assert.equal(new Set(items.map(item=>item.id)).size,items.length);
const identified = id => /^[a-z0-9-]+$/.test(id);
function references(refs) {
  assert.ok(Array.isArray(refs) && refs.length);
  for (const ref of refs) {
    assert.ok(Object.hasOwn(sources,ref.file), 'Unknown file '+ref.file);
    assert.ok(Number.isInteger(ref.page) && ref.page >= 1 && ref.page <= sources[ref.file].pages, 'Invalid page in '+ref.file);
    assert.ok(text(ref.note));
  }
}
function multipleChoice(question) {
  assert.ok(text(question.stem) && text(question.explanation));
  assert.ok(question.choices.length >= 3 && question.choices.length <= 6 && question.choices.every(text));
  assert.equal(new Set(question.choices).size,question.choices.length);
  assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < question.choices.length);
}

test('the study atlas has distinct stable IDs and valid course resources', () => {
  assert.equal(units.length,17);
  const concepts = units.flatMap(unit=>unit.concepts);
  distinctIds(units);
  distinctIds(concepts);
  for (const unit of units) {
    assert.ok(identified(unit.id) && text(unit.title) && text(unit.group) && text(unit.intro));
    assert.ok(unit.concepts.length >= 3);
  }
  for (const concept of concepts) {
    assert.ok(identified(concept.id));
    for (const field of ['title','hook','summary','detail','example','trap']) assert.ok(text(concept[field]));
    assert.ok(concept.logic.length>=3 && concept.logic.every(step=>text(step.label)&&text(step.text)));
    assert.ok(concept.recall.length>=2 && concept.recall.every(card=>text(card.q)&&text(card.a)));
    assert.ok(concept.contrast.every(item=>text(item.term)&&text(item.clue)));
    multipleChoice(concept.check);
    references(concept.source);
  }
});

test('question banks stay distinct and Christmas Gift has exactly 20 original questions', () => {
  assert.equal(read('gift').length,20);
  const types = {past:'past-exam','exam-style':'exam-style-ai',gift:'ai'};
  for (const [file,type] of Object.entries(types)) {
    assert.ok(read(file).every(question=>question.sourceType===type));
  }
  distinctIds(bank);
  for (const question of bank) {
    assert.ok(identified(question.id) && units.some(unit=>unit.id===question.unit));
    multipleChoice(question);
    assert.equal(question.why.length,question.choices.length);
    assert.ok(question.why.every(text));
    references(question.source);
    if (question.sourceType==='past-exam') {
      assert.ok(question.source.some(ref=>sources[ref.file].kind==='exam'));
      assert.ok(['keyed','derived'].includes(question.confidence));
    }
  }
});

test('review grades schedule different dates and omit suspended cards', () => {
  const now = Date.UTC(2026,11,8,12);
  const due = [0,1,2,3].map(rating=>schedule(null,rating,now).due);
  assert.ok(due.every((time,index)=>time > (due[index-1] ?? now)));
  const progress = readProgress();
  assert.ok(validateProgress(progress));
  progress.cards.a = schedule(null,0,now-dayMs);
  progress.flags.b = true;
  const cards = reviewCards([{id:'a'},{id:'b'},{id:'c'}],progress,now);
  assert.deepEqual(cards,{due:[{id:'a'}],fresh:[{id:'c'}]});
  assert.equal(schedule(schedule(null,2,now),2,now).reps,2);
  assert.equal(validateProgress({...progress,attempts:[{id:'a',at:'yesterday'}]}),false);
});

test('a recovered mistake requires success on two separate calendar days', () => {
  const now = new Date(2026,11,8,11).getTime();
  const progress = readProgress();
  const question = {id:'a',unit:'x',answer:1};
  assert.equal(logAnswer(progress,question,0,2,now),false);
  assert.deepEqual(openMistakes(progress),['a']);
  logAnswer(progress,question,1,1,now+100);
  logAnswer(progress,question,1,1,now+200);
  assert.deepEqual(progress.mistakes.a.days,[dateKey(now)]);
  logAnswer(progress,question,1,1,now+dayMs);
  assert.deepEqual(openMistakes(progress),[]);
  logAnswer(progress,question,0,0,now+dayMs);
  assert.deepEqual(openMistakes(progress),['a']);
});

test('mixed practice alternates units and exam dates use local days', () => {
  const queue = interleave(['a','a','a','b','b','b'].map((unit,index)=>({unit,index})));
  assert.equal(new Set(queue.map(item=>item.index)).size,6);
  assert.ok(queue.every((item,index)=>item.unit!==queue[index-1]?.unit));
  assert.equal(daysLeft('2026-12-12',new Date(2026,11,8,23)),4);
  assert.equal(daysLeft('',new Date()),null);
});

test('every flashcard is multiple choice and predictions reference real concepts', () => {
  const options = read('card-options');
  const predictions = read('predict');
  const concepts = units.flatMap(unit=>unit.concepts.map(item=>({...item,unit:unit.id})));
  const cards = new Map(concepts.flatMap(item=>item.recall.map((card,index)=>[item.id+'-'+(index+1),{...card,unit:item.unit}])));
  assert.equal(Object.keys(options).length,cards.size,'Her kartın seçenekleri olmalı');
  for (const [id,card] of cards) {
    const choices = options[id];
    assert.ok(choices, 'Seçeneksiz kart '+id);
    assert.ok(choices.length===3 && choices.every(text));
    assert.equal(new Set([card.a,...choices]).size,4,'Answers must differ for '+id);
  }
  assert.equal(Object.keys(predictions).length,16);
  for (const [id,exercise] of Object.entries(predictions)) {
    assert.ok(concepts.some(concept=>concept.id===id));
    assert.ok(text(exercise.prompt) && text(exercise.answer));
  }
});

test('new exam-style questions point to a concept in the same unit', () => {
  const concepts = new Map(units.flatMap(unit=>unit.concepts.map(item=>[item.id,unit.id])));
  const style = read('exam-style');
  assert.ok(style.length >= 39);
  for (const question of style.filter(item=>item.concept)) assert.equal(concepts.get(question.concept),question.unit,question.id);
  const covered = new Set(style.map(item=>item.unit));
  assert.ok(units.every(unit=>covered.has(unit.id)),'Her ünitede en az bir sınav tarzı soru olmalı');
});

test('a correct card answer is scheduled later than a wrong one', () => {
  const now = Date.UTC(2026,11,8,12);
  assert.ok(gradeCard(null,true,now).due > gradeCard(null,false,now).due);
  const twice = gradeCard(gradeCard(null,true,now),true,now);
  assert.ok(twice.interval > gradeCard(null,true,now).interval);
});

test('home links the four study sections and the Christmas Gift', async () => {
  const {today} = await import('../src/pages.js');
  const concepts = units.flatMap(unit=>unit.concepts.map(item=>({...item,unit:unit.id})));
  const cards = concepts.flatMap(item=>item.recall.map((card,index)=>({...card,id:item.id+'-'+(index+1),unit:item.unit})));
  const data = {units,concepts,cards,bank,byConcept:Object.fromEntries(concepts.map(item=>[item.id,item])),byQuestion:Object.fromEntries(bank.map(item=>[item.id,item]))};
  const html = today(data,readProgress());
  assert.deepEqual([...html.matchAll(/class="tile [^"]+" href="#([^"]+)"/g)].map(match=>match[1]),['map','quiz','cards','errors']);
  assert.match(html,/href="#quiz\/gift"/);
  assert.match(html,/class="xr-tree"/);
});
