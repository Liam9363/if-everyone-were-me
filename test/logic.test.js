import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAINS, TIERS, LAYERS, YEARS, PUNCHLINES, BALANCED } from '../js/content.js';
import { AVERAGE_TOTAL, QUIZ_LENGTH, drawQuiz, levelsOf, report, yearAt, encode, decode } from '../js/logic.js';

const right = (quiz) => quiz.map((x) => x.a);
const wrong = (quiz) => quiz.map((x) => (x.a + 1) % 4);
const answerOf = ([, o, fixed]) => o[fixed ?? 0];

test('문제은행이 온전하다', () => {
  const seen = new Set();
  for (const { questions, stages } of DOMAINS) {
    assert.equal(stages.length, 10);
    for (const [key, size] of [['easy', 5], ['medium', 5], ['hard', 10]]) {
      assert.equal(questions[key].length, size);
      for (const [q, o, fixed] of questions[key]) {
        assert.ok(!seen.has(q), `중복 문제: ${q}`);
        seen.add(q);
        assert.equal(new Set(o).size, 4, q);
        assert.ok(fixed === undefined || (fixed >= 0 && fixed < 4), q);
      }
    }
  }
  assert.equal(seen.size, 80);
  assert.equal(LAYERS.length, 10);
  assert.equal(YEARS.length, 37);
});

test('매번 영역마다 1, 2, 3, 3점 문제를 하나씩, 정답을 유지한 채 낸다', () => {
  const bank = new Map(DOMAINS.flatMap(({ questions }) => Object.values(questions).flat()).map((x) => [x[0], answerOf(x)]));
  for (let i = 0; i < 500; i++) {
    const quiz = drawQuiz();
    assert.equal(quiz.length, QUIZ_LENGTH);
    assert.equal(new Set(quiz.map((x) => x.id)).size, 16);
    assert.equal(quiz[0].points, 1);
    DOMAINS.forEach((_, d) => assert.deepEqual(quiz.filter((x) => x.d === d).map((x) => x.points), [1, 2, 3, 3]));
    for (const x of quiz) assert.equal(x.o[x.a], bank.get(x.q));
    assert.deepEqual(levelsOf(quiz, right(quiz)), [9, 9, 9, 9]);
    assert.deepEqual(levelsOf(quiz, wrong(quiz)), [0, 0, 0, 0]);
  }
});

test('모든 문제가 나오고 정답 위치가 고르다', () => {
  const ids = new Set();
  const at = [0, 0, 0, 0];
  for (let i = 0; i < 2000; i++) for (const x of drawQuiz()) { ids.add(x.id); at[x.a]++; }
  assert.equal(ids.size, 80);
  for (const n of at) assert.ok(n / 32000 > 0.2 && n / 32000 < 0.3, at.join());
});

test('다시 하면 안 풀어본 문제가 먼저 나온다', () => {
  const seen = new Set();
  for (let round = 0; round < 5; round++) {
    for (const x of drawQuiz(seen)) {
      assert.ok(!seen.has(x.id));
      seen.add(x.id);
    }
  }
  assert.equal(seen.size, 80);
  assert.equal(drawQuiz(seen).length, 16);
});

test('목표 정답률대로면 평균이 6점이다', () => {
  const mean = TIERS.reduce((sum, t) => sum + t.rate * t.points * t.count, 0);
  assert.ok(Math.abs(mean - 6) < 1e-9);
  assert.equal(AVERAGE_TOTAL, 24);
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
  assert.deepEqual([[2, 1, 3, 2], [5, 4, 5, 4], [6, 6, 6, 6], [9, 9, 9, 9]].map((l) => report(l).punchline), BALANCED.map((b) => b.text));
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
