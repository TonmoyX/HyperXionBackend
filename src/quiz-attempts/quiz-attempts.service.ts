import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { QuizzesService } from '../quizzes/quizzes.service';
import { presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { randomToken, safeEqual, sha256 } from '../common/utils/crypto';
import { scoreAttempt, shuffle } from './scoring';
import { StartAttemptDto, SubmitAttemptDto } from './dto/attempt.dto';

const NO_LIMIT_TTL_MS = 24 * 3600_000;
const SUBMIT_GRACE_MS = 10_000;

/**
 * Attempt lifecycle with server-side scoring. Every submission is bound to the attempt
 * token (the attempt ID alone is not authorization), validated against the questions
 * assigned to that attempt, time-limited server-side and accepted at most once.
 */
@Injectable()
export class QuizAttemptsService {
  private readonly logger = new Logger(QuizAttemptsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly quizzes: QuizzesService,
  ) {}

  async start(quizId: string, dto: StartAttemptDto) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { id: quizId, ...this.quizzes.publicAvailable() },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: { mediaAsset: true, options: { orderBy: { sortOrder: 'asc' }, include: { mediaAsset: true } } },
        },
      },
    });
    if (!quiz) throw AppError.notFound('Quiz');
    if (!quiz.questions.length) throw AppError.invalidState('This quiz has no questions.');

    if (quiz.maxAttemptsPerUser) {
      if (!dto.guestSessionId) throw AppError.validation('guestSessionId is required for this quiz.');
      const used = await this.prisma.quizAttempt.count({ where: { quizId, guestSessionId: dto.guestSessionId, status: { in: ['submitted', 'in_progress'] } } });
      if (used >= quiz.maxAttemptsPerUser) {
        throw new AppError('ATTEMPT_LIMIT_REACHED', 'You have used all attempts for this quiz.', HttpStatus.FORBIDDEN);
      }
    }

    const ordered = quiz.shuffleQuestions ? shuffle(quiz.questions) : quiz.questions;
    const token = randomToken(32);
    const now = Date.now();
    const expiresAt = new Date(now + (quiz.timeLimitSeconds ? quiz.timeLimitSeconds * 1000 : NO_LIMIT_TTL_MS));

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        quizId,
        guestSessionId: dto.guestSessionId ?? null,
        tokenHash: sha256(token),
        status: 'in_progress',
        expiresAt,
        totalQuestions: ordered.length,
        questions: { create: ordered.map((q, i) => ({ questionId: q.id, position: i + 1 })) },
      },
    });

    return {
      attemptId: attempt.id,
      attemptToken: token,
      startedAt: attempt.startedAt,
      expiresAt,
      timeLimitSeconds: quiz.timeLimitSeconds,
      quiz: { id: quiz.id, slug: quiz.slug, title: quiz.title, passingPercentage: quiz.passingPercentage },
      // Public payload: never includes isCorrect or explanations.
      questions: ordered.map((q, i) => ({
        id: q.id,
        position: i + 1,
        questionTextMd: q.questionTextMd,
        questionType: q.questionType,
        points: q.points,
        isRequired: q.isRequired,
        media: presentMedia(q.mediaAsset),
        options: (quiz.shuffleOptions && q.questionType !== 'true_false' ? shuffle(q.options) : q.options).map((o) => ({
          id: o.id,
          optionText: o.optionText,
          media: presentMedia(o.mediaAsset),
        })),
      })),
    };
  }

  private async authorize(attemptId: string, token: string | undefined) {
    if (!token) throw AppError.unauthenticated('Attempt token is required.');
    const attempt = await this.prisma.quizAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || !safeEqual(attempt.tokenHash, sha256(token))) throw AppError.notFound('Attempt');
    return attempt;
  }

  async submit(attemptId: string, token: string | undefined, dto: SubmitAttemptDto) {
    const attempt = await this.authorize(attemptId, token);
    if (attempt.status === 'submitted') throw AppError.invalidState('This attempt has already been submitted.');
    if (attempt.status !== 'in_progress') throw new AppError('ATTEMPT_EXPIRED', 'This attempt is no longer active.', HttpStatus.GONE);
    const now = new Date();
    if (now.getTime() > attempt.expiresAt.getTime() + SUBMIT_GRACE_MS) {
      await this.prisma.quizAttempt.updateMany({ where: { id: attemptId, status: 'in_progress' }, data: { status: 'expired' } });
      throw new AppError('ATTEMPT_EXPIRED', 'The time limit for this attempt has passed.', HttpStatus.GONE);
    }

    const attemptQuestions = await this.prisma.quizAttemptQuestion.findMany({
      where: { attemptId },
      orderBy: { position: 'asc' },
      include: { question: { include: { options: true } } },
    });
    const byQuestion = new Map(attemptQuestions.map((aq) => [aq.questionId, aq]));

    // Validate: every answer must target a question bound to this attempt, with that question's options.
    const answers = new Map<string, string[]>();
    const problems: string[] = [];
    for (const a of dto.answers) {
      const aq = byQuestion.get(a.questionId);
      if (!aq) {
        problems.push(`Question ${a.questionId} is not part of this attempt.`);
        continue;
      }
      if (answers.has(a.questionId)) problems.push(`Question ${aq.position} was answered more than once.`);
      const valid = new Set(aq.question.options.map((o) => o.id));
      const bad = a.optionIds.filter((id) => !valid.has(id));
      if (bad.length) problems.push(`Question ${aq.position} contains options that do not belong to it.`);
      if (aq.question.questionType !== 'multiple_select' && new Set(a.optionIds).size > 1) problems.push(`Question ${aq.position} accepts a single option.`);
      answers.set(a.questionId, [...new Set(a.optionIds)]);
    }
    if (problems.length) throw AppError.validation('Submitted answers are invalid.', problems);

    const score = scoreAttempt(
      attemptQuestions.map((aq) => ({ id: aq.questionId, questionType: aq.question.questionType, points: aq.question.points, options: aq.question.options })),
      answers,
    );
    const elapsedSeconds = Math.min(
      Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000),
      Math.round((attempt.expiresAt.getTime() - attempt.startedAt.getTime()) / 1000),
    );

    await this.prisma.$transaction(async (tx) => {
      // Atomic claim: only one concurrent submission can move in_progress → submitted.
      const claimed = await tx.quizAttempt.updateMany({
        where: { id: attemptId, status: 'in_progress' },
        data: {
          status: 'submitted',
          submittedAt: now,
          scorePoints: score.scorePoints,
          maximumPoints: score.maximumPoints,
          percentage: score.percentage,
          correctCount: score.correctCount,
          totalQuestions: score.totalQuestions,
          elapsedSeconds,
        },
      });
      if (claimed.count !== 1) throw AppError.invalidState('This attempt has already been submitted.');
      for (const r of score.results) {
        const aq = byQuestion.get(r.questionId)!;
        await tx.quizAttemptAnswer.create({
          data: {
            attemptQuestionId: aq.id,
            isCorrect: r.isCorrect,
            pointsAwarded: r.pointsAwarded,
            answeredAt: now,
            selectedOptions: { create: r.selectedOptionIds.map((optionId) => ({ optionId })) },
          },
        });
      }
    });

    return this.result(attemptId, token);
  }

  async result(attemptId: string, token: string | undefined) {
    const attempt = await this.authorize(attemptId, token);
    if (attempt.status !== 'submitted') throw AppError.invalidState('Results are available after submission.');
    const full = await this.prisma.quizAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: {
        quiz: { select: { id: true, slug: true, title: true, passingPercentage: true, showExplanations: true } },
        questions: {
          orderBy: { position: 'asc' },
          include: {
            question: { include: { options: { orderBy: { sortOrder: 'asc' } } } },
            answer: { include: { selectedOptions: true } },
          },
        },
      },
    });
    const reveal = full.quiz.showExplanations;
    const percentage = Number(full.percentage ?? 0);
    return {
      attemptId: full.id,
      status: full.status,
      quiz: { id: full.quiz.id, slug: full.quiz.slug, title: full.quiz.title, passingPercentage: full.quiz.passingPercentage },
      scorePoints: full.scorePoints,
      maximumPoints: full.maximumPoints,
      percentage,
      passed: percentage >= full.quiz.passingPercentage,
      correctCount: full.correctCount,
      totalQuestions: full.totalQuestions,
      elapsedSeconds: full.elapsedSeconds,
      startedAt: full.startedAt,
      submittedAt: full.submittedAt,
      showExplanations: reveal,
      questions: full.questions.map((aq) => ({
        position: aq.position,
        questionId: aq.questionId,
        questionTextMd: aq.question.questionTextMd,
        questionType: aq.question.questionType,
        points: aq.question.points,
        pointsAwarded: aq.answer?.pointsAwarded ?? 0,
        isCorrect: aq.answer?.isCorrect ?? false,
        selectedOptionIds: aq.answer?.selectedOptions.map((s) => s.optionId) ?? [],
        options: aq.question.options.map((o) => ({ id: o.id, optionText: o.optionText })),
        // Answer key + explanation only after submission and only when the quiz allows it.
        ...(reveal && {
          correctOptionIds: aq.question.options.filter((o) => o.isCorrect).map((o) => o.id),
          explanationMd: aq.question.explanationMd,
        }),
      })),
    };
  }

  /** Marks attempts that ran out of time as expired. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async expireStale() {
    const r = await this.prisma.quizAttempt.updateMany({
      where: { status: 'in_progress', expiresAt: { lt: new Date(Date.now() - SUBMIT_GRACE_MS) } },
      data: { status: 'expired' },
    });
    if (r.count) this.logger.log(`Expired ${r.count} quiz attempts`);
  }
}
