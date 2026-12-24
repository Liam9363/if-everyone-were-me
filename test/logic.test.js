import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAINS, LAYERS, YEARS, PUNCHLINES, BALANCED } from '../js/content.js';
import { ORDER, levelsOf, report, yearAt, encode, decode } from '../js/logic.js';

const correct = ORDER.map(({ d, i }) => DOMAINS[d].questions[i].a);

test('콘텐츠 개수가 맞다', () => {
  assert.equal(ORDER.length, 16);
  assert.equal(new Set(ORDER.map(({ d, i }) => `${d}${i}`)).size, 16);
  assert.equal(LAYERS.length, 10);
  assert.equal(YEARS.length, 37);
  for (const { stages, questions } of DOMAINS) {
    assert.equal(stages.length, 10);
    for (const { o, a } of questions) assert.ok(new Set(o).size === 4 && a >= 0 && a < 4);
  }
});

test('전부 맞히면 9점, 전부 틀리면 0점', () => {
  assert.deepEqual(levelsOf(correct), [9, 9, 9, 9]);
  assert.deepEqual(levelsOf(correct.map((a) => (a + 1) % 4)), [0, 0, 0, 0]);
});

test('영역마다 0~9점이 모두 나올 수 있다', () => {
  for (let d = 0; d < 4; d++) {
    const seen = new Set();
    for (let mask = 0; mask < 16; mask++) {
      seen.add(levelsOf(ORDER.map((o, n) => (o.d === d && mask & (1 << o.i) ? correct[n] : -1)))[d]);
    }
    assert.equal(seen.size, 10);
  }
});

test('기획안의 결과 예시와 같다', () => {
  const r = report([1, 6, 3, 2]);
  assert.equal(r.year, '기원전 1750년');
  assert.equal(r.pace, '평균보다 50% 느리게 발전했습니다.');
  assert.equal(r.punchline, PUNCHLINES.제도.과학);
});

test('현재, 균형, 양 끝', () => {
  assert.equal(yearAt(24, 2026), '2026년');
  assert.equal(report([6, 6, 6, 6]).pace, '평균과 같은 속도로 발전했습니다.');
  assert.equal(report([6, 8, 6, 7]).punchline, BALANCED);
  assert.equal(report([9, 9, 9, 9]).pace, '평균보다 50% 빠르게 발전했습니다.');
});

test('모든 점수 조합에 문구가 있다', () => {
  for (let n = 0; n < 10000; n++) {
    const r = report(decode(String(n).padStart(4, '0')));
    assert.ok(r.year && r.punchline && r.lines.every((l) => l.text));
  }
});

test('공유 값은 왕복되고 잘못된 값은 거른다', () => {
  assert.deepEqual(decode(encode([1, 6, 3, 2])), [1, 6, 3, 2]);
  for (const bad of [null, '', '163', '16321', '1a32', '<b>1']) assert.equal(decode(bad), null);
});
