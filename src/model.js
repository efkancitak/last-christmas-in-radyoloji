const key = 'last-christmas-study-v1';
export const dayMs = 86_400_000;

export function dateKey(time = Date.now()) {
  const date = new Date(time);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function daysLeft(date, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return null;
  const target = new Date(date + 'T12:00:00');
  if (Number.isNaN(target.getTime()) || dateKey(target) !== date) return null;
  return Math.round((target - new Date(dateKey(now) + 'T12:00:00')) / dayMs);
}

export function initial() {
  return {version:1, cards:{}, attempts:[], mastered:{}, visits:{}, flags:{}, mistakes:{}, sessions:[], examDate:'', theme:'dark', goal:15, intro:false, recent:null, snow:true};
}

function record(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function validateProgress(value) {
  const validCard = item => record(item) && Number.isFinite(item.due) && Number.isFinite(item.interval) && item.interval >= 0 && Number.isInteger(item.reps) && item.reps >= 1;
  const validAttempt = item => record(item) && typeof item.id === 'string' && typeof item.unit === 'string' && typeof item.right === 'boolean' && Number.isFinite(item.at) && [null, 0, 1, 2].includes(item.confidence);
  const validMistake = item => record(item) && Number.isFinite(item.at) && Array.isArray(item.days) && item.days.every(day => typeof day === 'string');
  return record(value) && value.version === 1
    && ['cards','mastered','visits','flags','mistakes'].every(field => record(value[field]))
    && Object.values(value.cards).every(validCard)
    && Object.values(value.mistakes).every(validMistake)
    && Array.isArray(value.attempts) && value.attempts.every(validAttempt)
    && Array.isArray(value.sessions) && value.sessions.every(item => record(item) && Number.isFinite(item.at) && Number.isFinite(item.minutes) && item.minutes >= 0)
    && [10, 15, 20, 30].includes(value.goal)
    && ['dark','light','system'].includes(value.theme)
    && typeof value.examDate === 'string' && (!value.examDate || daysLeft(value.examDate) !== null)
    && typeof value.intro === 'boolean'
    && (value.snow === undefined || typeof value.snow === 'boolean')
    && (value.recent === null || typeof value.recent === 'string');
}

export function readProgress() {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    if (validateProgress(parsed)) return {...initial(), ...parsed};
  } catch {}
  return initial();
}

export function saveProgress(progress) {
  try { localStorage.setItem(key, JSON.stringify(progress)); return true; }
  catch { return false; }
}

// 0 = yeniden, 1 = zor, 2 = iyi, 3 = kolay. Kart arayüzü 0 ve 2 kullanır.
export function schedule(previous, rating, now = Date.now()) {
  const interval = previous?.interval ?? 0;
  const next = [10 / 1440, Math.max(1, interval * 1.25), Math.max(3, interval * 2.1), Math.max(5, interval * 3)][rating];
  return {due: now + next * dayMs, interval: next, reps: (previous?.reps ?? 0) + 1};
}

export function gradeCard(previous, correct, now = Date.now()) {
  return schedule(previous, correct ? 2 : 0, now);
}

export function reviewCards(cards, progress, now = Date.now()) {
  return {
    due: cards.filter(item => !progress.flags[item.id] && progress.cards[item.id]?.due <= now).sort((a, b) => progress.cards[a.id].due - progress.cards[b.id].due),
    fresh: cards.filter(item => !progress.flags[item.id] && !progress.cards[item.id])
  };
}

export function logAnswer(progress, question, choice, confidence = null, now = Date.now()) {
  const right = choice === question.answer;
  progress.attempts.push({id:question.id, unit:question.unit, right, confidence, at:now});
  const previous = progress.mistakes[question.id];
  if (!right) progress.mistakes[question.id] = {at:now, days:[]};
  else if (previous) previous.days = [...new Set([...previous.days, dateKey(now)])];
  return right;
}

export function openMistakes(progress) {
  return Object.entries(progress.mistakes).filter(([, item]) => item.days.length < 2).sort((a, b) => b[1].at - a[1].at).map(([id]) => id);
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function interleave(items) {
  const groups = Map.groupBy(shuffled(items), item => item.unit);
  const queues = [...groups.values()].sort((a, b) => b.length - a.length);
  const list = [];
  let last;
  while (list.length < items.length) {
    const open = queues.filter(queue => queue.length);
    const pick = open.find(queue => queue[0].unit !== last) ?? open[0];
    const item = pick.shift();
    list.push(item);
    last = item.unit;
    queues.sort((a, b) => b.length - a.length);
  }
  return list;
}
