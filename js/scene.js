import { LAYERS } from './content.js';

// 시작 화면 그림: 모든 시대에 똑같은 얼굴의 '나'가 살고 있는 땅의 단면.
const me = (x, y, body, extra = '', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-13 0v-17a13 12 0 0 1 26 0V0z" fill="${body}"/>
  <path d="M5 0v-26a13 12 0 0 1 8 9V0z" fill="#0003"/>
  <circle cy="-38" r="13" fill="#f3cba4"/>
  <path d="M-14-37c-1-18 29-19 28 0-5-1-8-4-9-7-4 4-12 6-19 7z" fill="#1d1712"/>
  <path d="M-6-36h2M4-36h2M-3-30h6" stroke="#1d1712" stroke-width="2.4" stroke-linecap="round"/>
  ${extra}</g>`;

const room = (x, y, w) => `<path d="M${x - w} ${y}q-6-62 ${w * 0.5}-66h${w}q${w * 0.5 + 6} 4 ${w * 0.5} 66z" fill="#0000004d"/>`;

const PROPS = {
  rock: '<path d="M15-20l9-7 10 5-3 11-12 2z" fill="#b9b2ab"/><path d="M24-27l10 5-3 11z" fill="#8b847e"/>',
  fire: '<path d="M30 0c-14-6-9-20 0-31 0 9 12 13 9 23-1 5-4 8-9 8z" fill="#f2672a"/><path d="M31 0c-6-4-4-10 1-15 0 6 5 9 2 15z" fill="#ffd35c"/><path d="M18 0h26" stroke="#1d1712" stroke-width="5" stroke-linecap="round"/>',
  pot: '<path d="M22 0c-9-9-6-20 1-23v-5h16v5c7 3 10 14 1 23z" fill="#b4532c"/><path d="M19-13l4-4 4 4 4-4 4 4 4-4 4 4" fill="none" stroke="#ffe2b0" stroke-width="2"/>',
  law: '<path d="M-10-49l-2-13 7 6 5-8 5 8 7-6-2 13z" fill="#ffd35c"/><path d="M20 0v-32a11 11 0 0 1 22 0V0z" fill="#d8cfc2"/><path d="M25-30h12M25-23h12M25-16h12M25-9h8" stroke="#6d6257" stroke-width="2.4"/>',
  book: '<path d="M-19-46h38l-3-4h-6v-11h-20v11h-6z" fill="#1d1712"/><path d="M17-25l12 3 12-3v17l-12 3-12-3z" fill="#fff3d6"/><path d="M29-22v17" stroke="#85553a" stroke-width="2"/>',
  steam: '<path d="M-12-49a12 9 0 0 1 24 0h7v3h-31z" fill="#8d6b4a"/><path d="M20 0v-20h9v-12h9v12h8V0z" fill="#b8b3bd"/><circle cx="33" cy="-9" r="6" fill="#3f3b42"/><circle cx="38" cy="-40" r="5" fill="#ffffffb0"/><circle cx="46" cy="-48" r="7" fill="#ffffff80"/>',
  phone: '<rect x="9" y="-27" width="9" height="16" rx="2" fill="#1d1712"/><rect x="10.5" y="-25" width="6" height="11" fill="#d8f3ff"/>',
};

// [지층, 시작 y, 물결]
const BANDS = [[6, 92, 0], [5, 112, 5], [4, 186, -5], [3, 260, 5], [2, 334, -4], [1, 408, 5], [0, 482, -5]];

export function drawScene(el) {
  const ground = BANDS.map(([l, y, w]) => `<path d="M-1400 ${y}q100 ${w} 200 0${'t200 0'.repeat(15)}V1400H-1400z" fill="${LAYERS[l].bg}"/>`).join('');
  const crowd = ['#e2573d', '#f4f1ea', '#2f5fae', '#f0b63c', '#6b4a8c'];
  const people = Array.from({ length: 67 }, (_, i) => me(-1387 + i * 48, 95, crowd[i % 5], i % 3 === 1 ? PROPS.phone : '', 0.94)).join('');
  const cells = [
    [90, 181, '#7a6a5a', 'steam'], [292, 255, '#d9d2c4', 'book'], [98, 329, '#8c2f39', 'law'],
    [284, 403, '#8a6b3a', 'pot'], [104, 477, '#9b7a5b', 'fire'], [280, 551, '#8d6e55', 'rock'],
  ].map(([x, y, c, p]) => room(x + 12, y, 62) + me(x, y, c, PROPS[p], 1.04)).join('');
  el.innerHTML = `<svg>${ground}${people}${cells}</svg>`;
  // 넓은 화면에서는 그림을 키우는 대신 땅을 더 넓게 보여준다
  const fit = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    const s = Math.min(w / 390, 1.25);
    el.firstChild.setAttribute('viewBox', `${195 - w / s / 2} 0 ${w / s} ${h / s}`);
  });
  fit.observe(el);
}
