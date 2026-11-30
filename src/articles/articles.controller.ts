import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { ArticlesService } from './articles.service';
import { ArticleAdminQueryDto, ArticlePublicQueryDto, CreateArticleDto, UpdateArticleDto } from './dto/article.dto';

@ApiTags('public: articles')
@Controller('articles')
export class ArticlesPublicController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  list(@Query() q: ArticlePublicQueryDto) {
    return this.articles.publicList(q);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.articles.publicGet(slug);
  }
}

@ApiTags('admin: articles')
@Controller('admin/articles')
@AdminRoute(PERMISSIONS.CONTENT_MANAGE)
export class ArticlesAdminController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  list(@Query() q: ArticleAdminQueryDto) {
    return this.articles.adminList(q);
  }

  @Post()
  create(@Body() dto: CreateArticleDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.articles.create(dto, admin.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.adminGet(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateArticleDto) {
    return this.articles.update(id, dto);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto) {
    return this.articles.setStatus(id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.setStatus(id, 'draft');
  }

  @Post(':id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.setStatus(id, 'archived');
  }
}
