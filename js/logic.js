import { DOMAINS, POINTS, YEARS, PUNCHLINES, BALANCED } from './content.js';

export const AVERAGE_TOTAL = 24; // 추정값. 실제 응답이 쌓이면 보정한다.
const GAP = 3;

// 출제 순서: 쉬운 문제부터, 영역은 번갈아.
export const ORDER = POINTS.flatMap((_, i) => DOMAINS.map((_, d) => ({ d, i })));

// answers: ORDER와 같은 순서로 고른 보기의 위치
export function levelsOf(answers) {
  const levels = DOMAINS.map(() => 0);
  ORDER.forEach(({ d, i }, n) => {
    if (answers[n] === DOMAINS[d].questions[i].a) levels[d] += POINTS[i];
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
  if (hi - lo < GAP) return BALANCED;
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
