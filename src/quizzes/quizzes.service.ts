import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MediaService } from '../media/media.service';
import { presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { slugify } from '../common/utils/slug';
import { cleanMarkdown } from '../common/utils/markdown';
import { publishedNow, toDate } from '../common/utils/dates';
import { isPublic } from '../common/utils/publishing';
import { validateQuizStructure } from '../quiz-attempts/scoring';
import { ListQueryDto } from '../common/dto/list-query.dto';
import {
  AddOptionsDto,
  CreateOptionDto,
  CreateQuestionDto,
  CreateQuizCategoryDto,
  CreateQuizDto,
  QuizAdminQueryDto,
  QuizPublicQueryDto,
  ReorderDto,
  UpdateOptionDto,
  UpdateQuestionDto,
  UpdateQuizCategoryDto,
  UpdateQuizDto,
} from './dto/quiz.dto';

const builderInclude = {
  category: true,
  questions: {
    orderBy: { sortOrder: 'asc' as const },
    include: { mediaAsset: true, options: { orderBy: { sortOrder: 'asc' as const }, include: { mediaAsset: true } }, _count: { select: { attemptQuestions: true } } },
  },
  _count: { select: { attempts: true } },
};

/** Quiz builder (admin) and public quiz catalogue. Answer keys never leave admin endpoints. */
@Injectable()
export class QuizzesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  // ── Categories ───────────────────────────────────────────

  adminCategories() {
    return this.prisma.quizCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { quizzes: true } } } });
  }

  async createCategory(dto: CreateQuizCategoryDto) {
    const c = await this.prisma.quizCategory.create({ data: { ...dto, slug: dto.slug ?? slugify(dto.name) } });
    await this.audit.record({ action: 'quiz_category.created', entityType: 'quiz_category', entityId: c.id, after: c });
    await this.events.changed({ domain: 'quizzes', wasPublic: false, isPublic: c.isActive });
    return c;
  }

  async updateCategory(id: string, dto: UpdateQuizCategoryDto) {
    const before = await this.prisma.quizCategory.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Quiz category');
    const after = await this.prisma.quizCategory.update({ where: { id }, data: dto });
    await this.audit.record({ action: 'quiz_category.updated', entityType: 'quiz_category', entityId: id, before, after });
    await this.events.changed({ domain: 'quizzes', wasPublic: before.isActive, isPublic: after.isActive });
    return after;
  }

  // ── Quizzes ──────────────────────────────────────────────

  async adminList(q: QuizAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.QuizWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.categoryId && { categoryId: q.categoryId }),
      ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.quiz.findMany({ where, skip, take, orderBy: { updatedAt: 'desc' }, include: { category: { select: { id: true, name: true } }, _count: { select: { questions: true, attempts: true } } } }),
      this.prisma.quiz.count({ where }),
    ]);
    return new Paginated(items, total, page, limit);
  }

  async adminGet(id: string) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id }, include: builderInclude });
    if (!quiz) throw AppError.notFound('Quiz');
    return {
      ...quiz,
      questions: quiz.questions.map((qq) => ({
        ...qq,
        attemptCount: qq._count.attemptQuestions,
        media: presentMedia(qq.mediaAsset),
        options: qq.options.map((o) => ({ ...o, media: presentMedia(o.mediaAsset) })),
      })),
      validationErrors: validateQuizStructure(quiz.questions),
    };
  }

  private async findQuiz(id: string) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id } });
    if (!quiz) throw AppError.notFound('Quiz');
    return quiz;
  }

  async create(dto: CreateQuizDto, userId: string) {
    const quiz = await this.prisma.$transaction(async (tx) => {
      const created = await tx.quiz.create({ data: { ...this.quizData(dto), title: dto.title, slug: dto.slug ?? slugify(dto.title), status: 'draft', createdBy: userId } as Prisma.QuizUncheckedCreateInput });
      await this.audit.record({ action: 'quiz.created', entityType: 'quiz', entityId: created.id, after: created }, tx);
      return created;
    });
    return this.adminGet(quiz.id);
  }

  async update(id: string, dto: UpdateQuizDto) {
    const before = await this.findQuiz(id);
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.quiz.update({ where: { id }, data: this.quizData(dto) as Prisma.QuizUncheckedUpdateInput });
      await this.audit.record({ action: 'quiz.updated', entityType: 'quiz', entityId: id, before, after: updated }, tx);
      return updated;
    });
    await this.changed(before, after);
    return this.adminGet(id);
  }

  async validate(id: string) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id }, include: { questions: { include: { options: true } } } });
    if (!quiz) throw AppError.notFound('Quiz');
    const errors = validateQuizStructure(quiz.questions);
    return { valid: errors.length === 0, errors };
  }

  async setStatus(id: string, status: 'published' | 'archived' | 'draft', at?: Date) {
    const before = await this.findQuiz(id);
    if (status === 'published') {
      const { errors } = await this.validate(id);
      if (errors.length) throw AppError.validation('Quiz is not ready to publish.', errors);
    }
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.quiz.update({ where: { id }, data: { status, ...(status === 'published' && { publishedAt: at ?? before.publishedAt ?? new Date() }) } });
      await this.audit.record({ action: `quiz.${status === 'draft' ? 'unpublished' : status}`, entityType: 'quiz', entityId: id, before: { status: before.status }, after: { status: updated.status, publishedAt: updated.publishedAt } }, tx);
      return updated;
    });
    await this.changed(before, after);
    return this.adminGet(id);
  }

  // ── Questions & options ──────────────────────────────────

  async addQuestion(quizId: string, dto: CreateQuestionDto) {
    const quiz = await this.findQuiz(quizId);
    if (dto.mediaAssetId) await this.media.assertAttachable(dto.mediaAssetId);
    const options =
      dto.options ?? (dto.questionType === 'true_false' ? [{ optionText: 'True', isCorrect: true }, { optionText: 'False', isCorrect: false }] : []);
    this.assertOptionShape(dto.questionType, options);
    const max = await this.prisma.question.aggregate({ where: { quizId }, _max: { sortOrder: true } });
    const question = await this.prisma.$transaction(async (tx) => {
      const created = await tx.question.create({
        data: {
          quizId,
          questionTextMd: cleanMarkdown(dto.questionTextMd)!,
          questionType: dto.questionType,
          explanationMd: cleanMarkdown(dto.explanationMd),
          points: dto.points ?? 1,
          mediaAssetId: dto.mediaAssetId ?? null,
          isRequired: dto.isRequired ?? true,
          sortOrder: dto.sortOrder ?? (max._max.sortOrder ?? -1) + 1,
          options: { create: options.map((o, i) => ({ optionText: o.optionText, isCorrect: o.isCorrect, mediaAssetId: (o as CreateOptionDto).mediaAssetId ?? null, sortOrder: (o as CreateOptionDto).sortOrder ?? i })) },
        },
        include: { options: true },
      });
      await this.audit.record({ action: 'quiz.question_added', entityType: 'quiz', entityId: quizId, after: created }, tx);
      return created;
    });
    await this.changed(quiz, quiz);
    return question;
  }

  async updateQuestion(id: string, dto: UpdateQuestionDto) {
    const before = await this.prisma.question.findUnique({ where: { id }, include: { quiz: true, options: true } });
    if (!before) throw AppError.notFound('Question');
    if (dto.mediaAssetId) await this.media.assertAttachable(dto.mediaAssetId);
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.question.update({
        where: { id },
        data: {
          ...dto,
          ...(dto.questionTextMd !== undefined && { questionTextMd: cleanMarkdown(dto.questionTextMd)! }),
          ...(dto.explanationMd !== undefined && { explanationMd: cleanMarkdown(dto.explanationMd) }),
        },
        include: { options: true },
      });
      await this.audit.record({ action: 'quiz.question_updated', entityType: 'question', entityId: id, before: { ...before, quiz: undefined }, after: updated }, tx);
      return updated;
    });
    await this.guardPublishedValidity(before.quizId);
    await this.changed(before.quiz, before.quiz);
    return after;
  }

  async deleteQuestion(id: string) {
    const q = await this.prisma.question.findUnique({ where: { id }, include: { quiz: true, _count: { select: { attemptQuestions: true } } } });
    if (!q) throw AppError.notFound('Question');
    if (q._count.attemptQuestions > 0) throw AppError.conflict('This question has recorded attempts. Archive the quiz or create a new version instead of deleting it.');
    if (q.quiz.status === 'published') {
      const remaining = await this.prisma.question.count({ where: { quizId: q.quizId, id: { not: id } } });
      if (remaining === 0) throw AppError.invalidState('A published quiz must keep at least one question.');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.question.delete({ where: { id } });
      await this.audit.record({ action: 'quiz.question_deleted', entityType: 'quiz', entityId: q.quizId, before: { ...q, quiz: undefined } }, tx);
    });
    await this.changed(q.quiz, q.quiz);
    return { deleted: true };
  }

  async reorderQuestions(quizId: string, dto: ReorderDto) {
    const quiz = await this.findQuiz(quizId);
    const existing = await this.prisma.question.findMany({ where: { quizId }, select: { id: true } });
    const ids = new Set(existing.map((e) => e.id));
    if (dto.ids.length !== ids.size || dto.ids.some((id) => !ids.has(id))) throw AppError.validation('Reorder must include every question of the quiz exactly once.');
    await this.prisma.$transaction(dto.ids.map((id, i) => this.prisma.question.update({ where: { id }, data: { sortOrder: i } })));
    await this.audit.record({ action: 'quiz.questions_reordered', entityType: 'quiz', entityId: quizId, after: { order: dto.ids } });
    await this.changed(quiz, quiz);
    return this.adminGet(quizId);
  }

  async addOptions(questionId: string, dto: AddOptionsDto) {
    const q = await this.prisma.question.findUnique({ where: { id: questionId }, include: { quiz: true, options: true } });
    if (!q) throw AppError.notFound('Question');
    if (q.questionType === 'true_false' && q.options.length + dto.options.length > 2) throw AppError.validation('True/false questions have exactly two options.');
    for (const o of dto.options) if (o.mediaAssetId) await this.media.assertAttachable(o.mediaAssetId);
    const created = await this.prisma.$transaction(async (tx) => {
      const rows = [];
      let order = q.options.length;
      for (const o of dto.options) rows.push(await tx.answerOption.create({ data: { questionId, optionText: o.optionText, isCorrect: o.isCorrect, mediaAssetId: o.mediaAssetId ?? null, sortOrder: o.sortOrder ?? order++ } }));
      await this.audit.record({ action: 'quiz.options_added', entityType: 'question', entityId: questionId, after: rows }, tx);
      return rows;
    });
    await this.guardPublishedValidity(q.quizId);
    await this.changed(q.quiz, q.quiz);
    return created;
  }

  async updateOption(id: string, dto: UpdateOptionDto) {
    const before = await this.prisma.answerOption.findUnique({ where: { id }, include: { question: { include: { quiz: true } } } });
    if (!before) throw AppError.notFound('Answer option');
    if (dto.mediaAssetId) await this.media.assertAttachable(dto.mediaAssetId);
    const after = await this.prisma.$transaction(async (tx) => {
      // Single-answer question types: marking one option correct clears the others.
      if (dto.isCorrect === true && before.question.questionType !== 'multiple_select') {
        await tx.answerOption.updateMany({ where: { questionId: before.questionId, id: { not: id } }, data: { isCorrect: false } });
      }
      const updated = await tx.answerOption.update({ where: { id }, data: dto });
      await this.audit.record({ action: 'quiz.option_updated', entityType: 'answer_option', entityId: id, before: { optionText: before.optionText, isCorrect: before.isCorrect }, after: { optionText: updated.optionText, isCorrect: updated.isCorrect } }, tx);
      return updated;
    });
    await this.guardPublishedValidity(before.question.quizId);
    await this.changed(before.question.quiz, before.question.quiz);
    return after;
  }

  async deleteOption(id: string) {
    const o = await this.prisma.answerOption.findUnique({ where: { id }, include: { question: { include: { quiz: true } }, _count: { select: { selections: true } } } });
    if (!o) throw AppError.notFound('Answer option');
    if (o._count.selections > 0) throw AppError.conflict('This option has been selected in recorded attempts and cannot be deleted.');
    if (o.question.questionType === 'true_false') throw AppError.validation('True/false options cannot be removed; edit them instead.');
    await this.prisma.$transaction(async (tx) => {
      await tx.answerOption.delete({ where: { id } });
      await this.audit.record({ action: 'quiz.option_deleted', entityType: 'answer_option', entityId: id, before: { optionText: o.optionText, isCorrect: o.isCorrect } }, tx);
    });
    await this.guardPublishedValidity(o.question.quizId);
    await this.changed(o.question.quiz, o.question.quiz);
    return { deleted: true };
  }

  /** Published quizzes must stay valid; if an edit breaks them they revert to draft. */
  private async guardPublishedValidity(quizId: string) {
    const quiz = await this.findQuiz(quizId);
    if (quiz.status !== 'published') return;
    const { errors } = await this.validate(quizId);
    if (errors.length) {
      await this.prisma.quiz.update({ where: { id: quizId }, data: { status: 'draft' } });
      await this.audit.record({ action: 'quiz.auto_unpublished', entityType: 'quiz', entityId: quizId, after: { reason: errors } });
      await this.events.changed({ domain: 'quizzes', wasPublic: isPublic(quiz), isPublic: false, slug: quiz.slug });
    }
  }

  private assertOptionShape(type: string, options: { isCorrect: boolean }[]) {
    if (type === 'true_false' && options.length !== 2) throw AppError.validation('True/false questions have exactly two options.');
    if (type !== 'multiple_select' && options.filter((o) => o.isCorrect).length > 1) throw AppError.validation('Only one option can be correct for this question type.');
  }

  // ── Attempts (admin analytics) ───────────────────────────

  async attempts(quizId: string, q: ListQueryDto) {
    await this.findQuiz(quizId);
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where = { quizId };
    const [items, total, stats, byStatus] = await this.prisma.$transaction([
      this.prisma.quizAttempt.findMany({
        where,
        skip,
        take,
        orderBy: { startedAt: 'desc' },
        select: { id: true, status: true, startedAt: true, submittedAt: true, scorePoints: true, maximumPoints: true, percentage: true, correctCount: true, totalQuestions: true, elapsedSeconds: true, guestSessionId: true },
      }),
      this.prisma.quizAttempt.count({ where }),
      this.prisma.quizAttempt.aggregate({ where: { quizId, status: 'submitted' }, _avg: { percentage: true, elapsedSeconds: true }, _max: { percentage: true }, _count: { _all: true } }),
      this.prisma.quizAttempt.groupBy({ by: ['status'], where, _count: { _all: true }, orderBy: { status: 'asc' } }),
    ]);
    return new Paginated(items, total, page, limit, {
      summary: {
        submitted: stats._count._all,
        averagePercentage: stats._avg.percentage ? Number(stats._avg.percentage) : null,
        bestPercentage: stats._max.percentage ? Number(stats._max.percentage) : null,
        averageElapsedSeconds: stats._avg.elapsedSeconds ? Math.round(stats._avg.elapsedSeconds) : null,
        byStatus: Object.fromEntries(byStatus.map((s) => [s.status, (s._count as { _all: number })._all])),
        completionRate: total ? Math.round((stats._count._all / total) * 1000) / 10 : null,
      },
    });
  }

  // ── Public ───────────────────────────────────────────────

  publicAvailable(now = new Date()): Prisma.QuizWhereInput {
    const pub = publishedNow();
    return {
      status: pub.status,
      AND: [
        ...pub.AND,
        { OR: [{ categoryId: null }, { category: { isActive: true } }] },
        { OR: [{ availableFrom: null }, { availableFrom: { lte: now } }] },
        { OR: [{ availableUntil: null }, { availableUntil: { gte: now } }] },
      ],
    };
  }

  async publicCategories() {
    return this.cache.wrap('public:quizzes:categories', 300, async () => {
      const cats = await this.prisma.quizCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { quizzes: { where: publishedNow() } } } },
      });
      return cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description, quizCount: c._count.quizzes }));
    });
  }

  async publicList(q: QuizPublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const r = await this.cache.wrap(`public:quizzes:list:${JSON.stringify({ ...q, page, limit })}`, 120, async () => {
      const where: Prisma.QuizWhereInput = {
        ...this.publicAvailable(),
        ...(q.category && { category: { slug: q.category, isActive: true } }),
        ...(q.difficulty && { difficulty: q.difficulty }),
        ...(q.q && { title: { contains: q.q, mode: 'insensitive' } }),
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.quiz.findMany({
          where,
          skip,
          take,
          orderBy: { publishedAt: 'desc' },
          include: { category: { select: { name: true, slug: true } }, _count: { select: { questions: true } } },
        }),
        this.prisma.quiz.count({ where }),
      ]);
      return { items: items.map((x) => this.publicQuiz(x)), total };
    });
    return new Paginated(r.items, r.total, page, limit);
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:quizzes:detail:${slug}`, 120, async () => {
      const quiz = await this.prisma.quiz.findFirst({
        where: { slug, ...this.publicAvailable() },
        include: { category: { select: { name: true, slug: true } }, _count: { select: { questions: true } }, questions: { select: { points: true } } },
      });
      if (!quiz) throw AppError.notFound('Quiz');
      return { ...this.publicQuiz(quiz), descriptionMd: quiz.descriptionMd, totalPoints: quiz.questions.reduce((s, x) => s + x.points, 0) };
    });
  }

  /** Public quiz shape — intentionally contains no questions or answer keys. */
  private publicQuiz(x: Prisma.QuizGetPayload<{ include: { category: { select: { name: true; slug: true } }; _count: { select: { questions: true } } } }>) {
    return {
      id: x.id,
      slug: x.slug,
      title: x.title,
      summary: x.summary,
      difficulty: x.difficulty,
      category: x.category,
      timeLimitSeconds: x.timeLimitSeconds,
      passingPercentage: x.passingPercentage,
      maxAttemptsPerUser: x.maxAttemptsPerUser,
      questionCount: x._count.questions,
      availableUntil: x.availableUntil,
      publishedAt: x.publishedAt,
    };
  }

  private quizData(dto: UpdateQuizDto) {
    return {
      ...dto,
      ...(dto.descriptionMd !== undefined && { descriptionMd: cleanMarkdown(dto.descriptionMd) }),
      ...(dto.availableFrom !== undefined && { availableFrom: toDate(dto.availableFrom) }),
      ...(dto.availableUntil !== undefined && { availableUntil: toDate(dto.availableUntil) }),
    };
  }

  private async changed(before: { status: never | string; publishedAt: Date | null; slug: string }, after: { status: string; publishedAt: Date | null; slug: string }) {
    await this.events.changed({
      domain: 'quizzes',
      wasPublic: isPublic(before as never),
      isPublic: isPublic(after as never),
      slug: after.slug,
      extraTags: before.slug !== after.slug ? [`quizzes:${before.slug}`] : [],
    });
  }
}
