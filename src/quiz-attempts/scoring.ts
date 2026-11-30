import type { QuizQuestionType } from '@prisma/client';

export interface ScorableQuestion {
  id: string;
  questionType: QuizQuestionType;
  points: number;
  options: { id: string; isCorrect: boolean }[];
}

export interface QuestionScore {
  questionId: string;
  isCorrect: boolean;
  pointsAwarded: number;
  selectedOptionIds: string[];
}

/**
 * Single-choice / true-false: the one selected option must be correct → full points, else zero.
 * Multiple-select (v1.0): exact match — every correct option selected and no incorrect option.
 */
export function scoreQuestion(q: ScorableQuestion, selected: string[]): QuestionScore {
  const unique = [...new Set(selected)];
  const correct = new Set(q.options.filter((o) => o.isCorrect).map((o) => o.id));
  let isCorrect: boolean;
  if (q.questionType === 'multiple_select') {
    isCorrect = unique.length === correct.size && correct.size > 0 && unique.every((id) => correct.has(id));
  } else {
    isCorrect = unique.length === 1 && correct.has(unique[0]);
  }
  return { questionId: q.id, isCorrect, pointsAwarded: isCorrect ? q.points : 0, selectedOptionIds: unique };
}

export function scoreAttempt(questions: ScorableQuestion[], answers: Map<string, string[]>) {
  const results = questions.map((q) => scoreQuestion(q, answers.get(q.id) ?? []));
  const scorePoints = results.reduce((s, r) => s + r.pointsAwarded, 0);
  const maximumPoints = questions.reduce((s, q) => s + q.points, 0);
  const percentage = maximumPoints === 0 ? 0 : Math.round((scorePoints / maximumPoints) * 10000) / 100;
  return {
    results,
    scorePoints,
    maximumPoints,
    percentage,
    correctCount: results.filter((r) => r.isCorrect).length,
    totalQuestions: questions.length,
  };
}

/** Fisher–Yates shuffle (non-mutating). */
export function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Structural rules a quiz must satisfy before publication. */
export function validateQuizStructure(questions: { id: string; questionTextMd: string; questionType: QuizQuestionType; points: number; options: { optionText: string; isCorrect: boolean }[] }[]): string[] {
  const errors: string[] = [];
  if (questions.length === 0) errors.push('Quiz must contain at least one question.');
  questions.forEach((q, i) => {
    const n = i + 1;
    const correct = q.options.filter((o) => o.isCorrect).length;
    if (!q.questionTextMd.trim()) errors.push(`Question ${n}: text is required.`);
    if (q.points <= 0) errors.push(`Question ${n}: points must be positive.`);
    if (q.options.some((o) => !o.optionText.trim())) errors.push(`Question ${n}: every option needs text.`);
    switch (q.questionType) {
      case 'single_choice':
        if (q.options.length < 2) errors.push(`Question ${n}: single choice needs at least 2 options.`);
        if (correct !== 1) errors.push(`Question ${n}: single choice needs exactly 1 correct option.`);
        break;
      case 'true_false':
        if (q.options.length !== 2) errors.push(`Question ${n}: true/false needs exactly 2 options.`);
        if (correct !== 1) errors.push(`Question ${n}: true/false needs exactly 1 correct option.`);
        break;
      case 'multiple_select':
        if (q.options.length < 3) errors.push(`Question ${n}: multiple select needs at least 3 options.`);
        if (correct < 2) errors.push(`Question ${n}: multiple select needs more than one correct option.`);
        if (correct === q.options.length) errors.push(`Question ${n}: multiple select needs at least one incorrect option.`);
        break;
    }
  });
  return errors;
}
