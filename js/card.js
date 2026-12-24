import { LAYERS } from './content.js';

// 스토리용 공유 이미지 (1080×1920)
const W = 1080, H = 1920, X = 90;
const TITLE = '"Gasoek One", sans-serif';
const BODY = '"IBM Plex Sans KR", sans-serif';

function wrap(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(next).width > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

export async function drawCard(r, address) {
  const all = r.year + r.punchline + r.lines.map((l) => l.text).join('');
  await Promise.allSettled([
    document.fonts.load(`100px ${TITLE}`, `당신의인류는에있습니다${all}`),
    document.fonts.load(`600 40px ${BODY}`, all),
    document.fonts.load(`400 32px ${BODY}`, all),
  ]);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d');
  const text = (s, x, y, font, color) => { ctx.font = font; ctx.fillStyle = color; ctx.fillText(s, x, y); };

  ctx.fillStyle = LAYERS[9].bg;
  ctx.fillRect(0, 0, W, H);
  text('인류 보고서', X, 200, `600 38px ${BODY}`, '#fff');
  text('나의 인류는', X, 300, `68px ${TITLE}`, '#fff');
  const year = `${r.year}에`;
  let size = 136;
  do { ctx.font = `${size}px ${TITLE}`; } while (ctx.measureText(year).width > W - 2 * X && (size -= 4));
  text(year, X, 450, ctx.font, '#fff');
  text('있습니다', X, 550, `68px ${TITLE}`, '#fff');

  const top = 620, bottom = 1480, line = 88;
  const thin = (bottom - top - line * 4) / 10;
  let y = top;
  for (let l = 9; l >= 0; l--) {
    const here = r.lines.filter((x) => x.level === l);
    const h = thin + here.length * line;
    ctx.fillStyle = LAYERS[l].bg;
    ctx.fillRect(0, y, W, h + 1);
    text(LAYERS[l].name, X, y + (here.length ? 58 : thin / 2 + 11), `400 30px ${BODY}`, LAYERS[l].ink);
    here.forEach((x, i) => text(x.text, 300, y + thin / 2 + line * i + 58, `600 42px ${BODY}`, LAYERS[l].ink));
    y += h;
  }
  ctx.fillStyle = '#1b1819';
  ctx.fillRect(0, bottom, W, H - bottom);
  ctx.font = `56px ${TITLE}`;
  wrap(ctx, r.punchline, W - 2 * X).forEach((s, i) => text(s, X, 1590 + i * 78, `56px ${TITLE}`, '#fff'));
  text(`전 인류가 나라면  ${address}`, X, 1830, `400 32px ${BODY}`, '#fff');
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
