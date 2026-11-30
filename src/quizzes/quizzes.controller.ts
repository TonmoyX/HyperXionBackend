import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { QuizzesService } from './quizzes.service';
import {
  AddOptionsDto,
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

@ApiTags('public: quizzes')
@Controller()
export class QuizzesPublicController {
  constructor(private readonly quizzes: QuizzesService) {}

  @Get('quiz-categories')
  categories() {
    return this.quizzes.publicCategories();
  }

  @Get('quizzes')
  list(@Query() q: QuizPublicQueryDto) {
    return this.quizzes.publicList(q);
  }

  @Get('quizzes/:slug')
  get(@Param('slug') slug: string) {
    return this.quizzes.publicGet(slug);
  }
}

@ApiTags('admin: quizzes')
@Controller('admin')
@AdminRoute(PERMISSIONS.QUIZZES_MANAGE)
export class QuizzesAdminController {
  constructor(private readonly quizzes: QuizzesService) {}

  @Get('quiz-categories')
  categories() {
    return this.quizzes.adminCategories();
  }

  @Post('quiz-categories')
  createCategory(@Body() dto: CreateQuizCategoryDto) {
    return this.quizzes.createCategory(dto);
  }

  @Patch('quiz-categories/:id')
  updateCategory(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQuizCategoryDto) {
    return this.quizzes.updateCategory(id, dto);
  }

  @Get('quizzes')
  list(@Query() q: QuizAdminQueryDto) {
    return this.quizzes.adminList(q);
  }

  @Post('quizzes')
  create(@Body() dto: CreateQuizDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.quizzes.create(dto, admin.id);
  }

  @Get('quizzes/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.adminGet(id);
  }

  @Patch('quizzes/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQuizDto) {
    return this.quizzes.update(id, dto);
  }

  @Get('quizzes/:id/validate')
  validate(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.validate(id);
  }

  @Post('quizzes/:id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto) {
    return this.quizzes.setStatus(id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post('quizzes/:id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.setStatus(id, 'draft');
  }

  @Post('quizzes/:id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.setStatus(id, 'archived');
  }

  @Get('quizzes/:id/attempts')
  attempts(@Param('id', ParseUUIDPipe) id: string, @Query() q: ListQueryDto) {
    return this.quizzes.attempts(id, q);
  }

  @Post('quizzes/:id/questions')
  addQuestion(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateQuestionDto) {
    return this.quizzes.addQuestion(id, dto);
  }

  @Post('quizzes/:id/questions/reorder')
  @HttpCode(200)
  reorder(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.quizzes.reorderQuestions(id, dto);
  }

  @Patch('questions/:id')
  updateQuestion(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQuestionDto) {
    return this.quizzes.updateQuestion(id, dto);
  }

  @Delete('questions/:id')
  deleteQuestion(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.deleteQuestion(id);
  }

  @Post('questions/:id/options')
  addOptions(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddOptionsDto) {
    return this.quizzes.addOptions(id, dto);
  }

  @Patch('answer-options/:id')
  updateOption(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOptionDto) {
    return this.quizzes.updateOption(id, dto);
  }

  @Delete('answer-options/:id')
  deleteOption(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizzes.deleteOption(id);
  }
}
