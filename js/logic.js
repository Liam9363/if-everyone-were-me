import { DOMAINS, TIERS, YEARS, PUNCHLINES, BALANCED } from './content.js';

export const AVERAGE_TOTAL = 24; // 영역 평균 6점 × 4
export const QUIZ_LENGTH = DOMAINS.length * TIERS.reduce((n, t) => n + t.count, 0);
const GAP = 3;

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 문제은행에서 16문제를 뽑는다. 쉬운 문제부터 내고, 영역은 라운드마다 섞는다.
// seen: 이미 풀어본 문제 id. 안 풀어본 문제를 먼저 낸다.
export function drawQuiz(seen = new Set(), rand = Math.random) {
  return TIERS.flatMap(({ key, points, count }) => {
    const picks = DOMAINS.map(({ questions }, d) => {
      const all = shuffle(questions[key].map((raw, n) => ({ id: `${d}-${key}-${n}`, d, points, raw })), rand);
      return [...all.filter((x) => !seen.has(x.id)), ...all.filter((x) => seen.has(x.id))].slice(0, count);
    });
    return Array.from({ length: count }, (_, i) => shuffle(picks.map((p) => p[i]), rand)).flat();
  }).map(({ raw: [q, options, fixed], ...rest }) => {
    const o = fixed === undefined ? shuffle(options, rand) : options;
    return { ...rest, q, o, a: o.indexOf(options[fixed ?? 0]) };
  });
}

// picks: quiz와 같은 순서로 고른 보기의 위치
export function levelsOf(quiz, picks) {
  const levels = DOMAINS.map(() => 0);
  quiz.forEach(({ d, a, points }, n) => {
    if (picks[n] === a) levels[d] += points;
  });
  return levels;
}

export function yearAt(total, thisYear = new Date().getFullYear()) {
  return YEARS[total] ?? `${thisYear}년`;
}

export function paceOf(total) {
  const pct = Math.round((total / AVERAGE_TOTAL - 1) * 100);
  if (total === 0) return '아직 발전을 시작하지 않았습니다.';
  if (pct === 0) return '평균과 같은 속도로 발전했습니다.';
  return `평균보다 ${Math.abs(pct)}% ${pct < 0 ? '느리게' : '빠르게'} 발전했습니다.`;
}

export function punchlineOf(levels) {
  const hi = Math.max(...levels);
  const lo = Math.min(...levels);
  if (hi - lo < GAP) {
    const total = levels.reduce((a, b) => a + b, 0);
    return BALANCED.find((b) => total <= b.max).text;
  }
  return PUNCHLINES[DOMAINS[levels.indexOf(hi)].name][DOMAINS[levels.indexOf(lo)].name];
}

export function report(levels, thisYear) {
  const total = levels.reduce((a, b) => a + b, 0);
  return {
    levels,
    total,
    year: yearAt(total, thisYear),
    pace: paceOf(total),
    lines: levels.map((level, d) => ({ domain: DOMAINS[d].name, level, text: DOMAINS[d].stages[level] })),
    punchline: punchlineOf(levels),
  };
}

// 공유 링크의 r 값: 영역 점수 네 자리. 예: 1632
export const encode = (levels) => levels.join('');
export const decode = (s) => (/^[0-9]{4}$/.test(s ?? '') ? [...s].map(Number) : null);
