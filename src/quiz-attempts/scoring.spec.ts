import { scoreAttempt, scoreQuestion, shuffle, validateQuizStructure } from './scoring';

const single = { id: 'q1', questionType: 'single_choice' as const, points: 2, options: [{ id: 'a', isCorrect: true }, { id: 'b', isCorrect: false }] };
const tf = { id: 'q2', questionType: 'true_false' as const, points: 1, options: [{ id: 't', isCorrect: false }, { id: 'f', isCorrect: true }] };
const multi = {
  id: 'q3',
  questionType: 'multiple_select' as const,
  points: 3,
  options: [{ id: 'x', isCorrect: true }, { id: 'y', isCorrect: true }, { id: 'z', isCorrect: false }],
};

describe('quiz scoring', () => {
  it('awards full points for a correct single choice and zero otherwise', () => {
    expect(scoreQuestion(single, ['a'])).toMatchObject({ isCorrect: true, pointsAwarded: 2 });
    expect(scoreQuestion(single, ['b'])).toMatchObject({ isCorrect: false, pointsAwarded: 0 });
    expect(scoreQuestion(single, [])).toMatchObject({ isCorrect: false, pointsAwarded: 0 });
    expect(scoreQuestion(single, ['a', 'b'])).toMatchObject({ isCorrect: false });
  });

  it('scores true/false', () => {
    expect(scoreQuestion(tf, ['f']).isCorrect).toBe(true);
    expect(scoreQuestion(tf, ['t']).isCorrect).toBe(false);
  });

  it('uses exact-match scoring for multiple select', () => {
    expect(scoreQuestion(multi, ['x', 'y']).pointsAwarded).toBe(3);
    expect(scoreQuestion(multi, ['y', 'x', 'x']).pointsAwarded).toBe(3);
    expect(scoreQuestion(multi, ['x']).pointsAwarded).toBe(0);
    expect(scoreQuestion(multi, ['x', 'y', 'z']).pointsAwarded).toBe(0);
  });

  it('computes percentage = awarded / maximum * 100', () => {
    const r = scoreAttempt([single, tf, multi], new Map([['q1', ['a']], ['q2', ['t']], ['q3', ['x', 'y']]]));
    expect(r.scorePoints).toBe(5);
    expect(r.maximumPoints).toBe(6);
    expect(r.percentage).toBe(83.33);
    expect(r.correctCount).toBe(2);
    expect(r.totalQuestions).toBe(3);
  });

  it('shuffle keeps all elements', () => {
    const s = shuffle([1, 2, 3, 4, 5]);
    expect(s.sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('validates quiz structure before publishing', () => {
    expect(validateQuizStructure([])).toContain('Quiz must contain at least one question.');
    const errs = validateQuizStructure([
      { id: '1', questionTextMd: 'Q', questionType: 'single_choice', points: 1, options: [{ optionText: 'A', isCorrect: true }, { optionText: 'B', isCorrect: true }] },
      { id: '2', questionTextMd: 'Q', questionType: 'multiple_select', points: 1, options: [{ optionText: 'A', isCorrect: true }, { optionText: 'B', isCorrect: false }, { optionText: 'C', isCorrect: false }] },
    ]);
    expect(errs.some((e) => e.includes('exactly 1 correct'))).toBe(true);
    expect(errs.some((e) => e.includes('more than one correct'))).toBe(true);
  });
});
