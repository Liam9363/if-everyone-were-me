import { LAYERS } from './content.js';
import { QUIZ_LENGTH, drawQuiz, levelsOf, report, yearAt, encode, decode } from './logic.js';
import { drawScene } from './scene.js';
import { drawCard } from './card.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'if-everyone-were-me:quiz';
const SEEN = 'if-everyone-were-me:seen';
const OPTION_LAYERS = [2, 3, 4, 5];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let quiz = [];
let answers = [];
let current = null;
let locked = false;

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  scrollTo(0, 0);
}

// 새로고침해도 풀던 문제로 돌아온다
function save() {
  try { sessionStorage.setItem(SAVE, JSON.stringify({ quiz, answers })); } catch { /* 저장이 막힌 브라우저 */ }
}
function restore() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SAVE));
    if (s.quiz.length === QUIZ_LENGTH && s.answers.length <= QUIZ_LENGTH) ({ quiz, answers } = s);
  } catch { /* 저장된 것이 없음 */ }
}

// 다시 할 때 새로운 문제가 먼저 나오도록 풀어본 문제를 기억한다
function readSeen() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN))); } catch { return new Set(); }
}
function markSeen(id) {
  try { localStorage.setItem(SEEN, JSON.stringify([...readSeen().add(id)])); } catch { /* 저장이 막힌 브라우저 */ }
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function ask() {
  const n = answers.length;
  const { q, o } = quiz[n];
  locked = false;
  $('bar').value = n + 1;
  $('count').textContent = `${n + 1} / ${quiz.length}`;
  $('question').textContent = q;
  $('options').replaceChildren(...o.map((label, k) => {
    const b = el('button', label);
    const layer = LAYERS[OPTION_LAYERS[k]];
    b.style.setProperty('--bg', layer.bg);
    b.style.setProperty('--fg', layer.ink);
    b.onclick = () => pick(b, k);
    return b;
  }));
  show('quiz');
  $('question').focus({ preventScroll: true });
}

function pick(button, k) {
  if (locked) return; // 연속으로 눌러도 한 번만
  locked = true;
  button.classList.add('picked');
  setTimeout(() => {
    markSeen(quiz[answers.length].id);
    answers.push(k);
    save();
    if (answers.length < quiz.length) ask();
    else climb();
  }, 220);
}

function begin() {
  quiz = drawQuiz(readSeen());
  answers = [];
  save();
  try { history.replaceState(null, '', location.pathname); } catch { /* 주소를 못 바꾸는 미리보기 화면 */ }
  ask();
}

// 구석기부터 내 시대까지 올라간다
function climb() {
  const r = report(levelsOf(quiz, answers));
  $('shaft').replaceChildren(...LAYERS.map((l) => {
    const d = el('div');
    d.style.background = l.bg;
    return d;
  }).reverse());
  show('climb');
  const time = reduced ? 900 : 3000;
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, Math.max(0, (now - t0) / (time * 0.8)));
    const at = r.total * (1 - (1 - p) ** 2);
    $('ticker').textContent = yearAt(reduced ? r.total : Math.round(at));
    // 화면 중앙이 총점 위치의 지층에 오도록
    if (!reduced || p === 0) {
      const level = (reduced ? r.total : at) / 4;
      $('shaft').style.transform = `translateY(${Math.min(500, Math.max(0, (level + 0.5) * 60 - 50))}vh)`;
    }
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => showResult(r, true), time);
}

function showResult(r, mine) {
  current = r;
  $('who').textContent = mine ? '인류 보고서' : '친구가 보낸 인류 보고서';
  $('headline').replaceChildren(mine ? '당신의 인류는' : '친구의 인류는', el('b', `${r.year}에`), '있습니다.');
  $('pace').textContent = r.pace;
  $('strata').replaceChildren(...LAYERS.map((l, level) => {
    const row = el('div', null, 'layer');
    row.style.cssText = `background:${l.bg};color:${l.ink}`;
    const right = el('div');
    for (const x of r.lines.filter((x) => x.level === level)) {
      const p = el('p');
      p.append(el('span', x.domain), x.text);
      right.append(p);
      row.classList.add('on');
    }
    row.append(el('span', l.name), right);
    return row;
  }).reverse());
  $('punchline').textContent = r.punchline;
  $('mine').hidden = $('answers').hidden = !mine;
  $('theirs').hidden = mine;
  $('answers').open = false;
  if (mine) {
    $('answers').lastElementChild.replaceChildren(...quiz.map(({ q, o, a }, n) => {
      const li = el('li', q);
      const ok = answers[n] === a;
      li.append(el('span', ok ? `${o[a]} (맞음)` : `정답 ${o[a]}, 내 답 ${o[answers[n]]}`, ok ? 'ok' : 'no'));
      return li;
    }));
  }
  show('result');
  $('headline').focus({ preventScroll: true });
}

const shareUrl = () => `${location.origin}${location.pathname}?r=${encode(current.levels)}`;

async function share() {
  const title = `내 인류는 ${current.year}에 있습니다`;
  if (navigator.share) {
    try {
      await navigator.share({ title, text: `${title}\n${current.punchline}`, url: shareUrl() });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${title}\n${current.punchline}\n${shareUrl()}`);
    toast('링크를 복사했습니다. 친구에게 붙여넣어 주세요.');
  } catch {
    toast('이 브라우저에서는 공유할 수 없습니다.');
  }
}

async function saveImage() {
  $('image').disabled = true;
  try {
    const blob = await drawCard(current, (location.host + location.pathname).replace(/(index\.html)?$/, '').replace(/\/$/, ''));
    const file = new File([blob], '내-인류.png', { type: 'image/png' });
    // 휴대폰은 공유 창에서 사진 저장이나 인스타그램을 고른다
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
    } else {
      const a = el('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') toast('이미지를 저장하지 못했습니다.');
  } finally {
    $('image').disabled = false;
  }
}

$('go').onclick = $('again').onclick = $('try').onclick = begin;
$('back').onclick = () => {
  if (locked) return;
  if (!answers.length) return show('start');
  answers.pop();
  save();
  ask();
};
$('share').onclick = share;
$('image').onclick = saveImage;

drawScene($('scene'));
const friend = decode(new URLSearchParams(location.search).get('r'));
restore();
if (friend) showResult(report(friend), false);
else if (quiz.length && answers.length === quiz.length) showResult(report(levelsOf(quiz, answers)), true);
else if (answers.length) ask();
