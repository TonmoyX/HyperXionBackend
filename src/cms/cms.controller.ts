import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { AdminListQueryDto } from '../common/dto/list-query.dto';
import { CmsService } from './cms.service';
import { SECTION_KEYS, SETTING_KEYS } from './blocks';
import { CreateNavItemDto, CreatePageDto, UpdateNavItemDto, UpdatePageDto, UpdateSettingsDto } from './dto/cms.dto';

@ApiTags('public: site')
@Controller()
export class CmsPublicController {
  constructor(private readonly cms: CmsService) {}

  @Get('site/settings')
  settings() {
    return this.cms.publicSettings();
  }

  @Get('navigation')
  navigation() {
    return this.cms.publicNavigation();
  }

  @Get('pages/:slug')
  page(@Param('slug') slug: string) {
    return this.cms.publicPage(slug);
  }
}

@ApiTags('admin: cms')
@Controller('admin')
export class CmsAdminController {
  constructor(private readonly cms: CmsService) {}

  @Get('pages/section-types')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  sectionTypes() {
    return SECTION_KEYS;
  }

  @Get('pages')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  pages(@Query() q: AdminListQueryDto) {
    return this.cms.adminPages(q);
  }

  @Post('pages')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  createPage(@Body() dto: CreatePageDto) {
    return this.cms.createPage(dto);
  }

  @Get('pages/:id')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  page(@Param('id', ParseUUIDPipe) id: string) {
    return this.cms.adminPage(id);
  }

  @Patch('pages/:id')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  updatePage(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePageDto) {
    return this.cms.updatePage(id, dto);
  }

  @Post('pages/:id/publish')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  publish(@Param('id', ParseUUIDPipe) id: string) {
    return this.cms.setPageStatus(id, 'published');
  }

  @Post('pages/:id/unpublish')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.cms.setPageStatus(id, 'draft');
  }

  @Post('pages/:id/archive')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.cms.setPageStatus(id, 'archived');
  }

  @Get('navigation')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  navigation() {
    return this.cms.adminNavigation();
  }

  @Post('navigation')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  createNav(@Body() dto: CreateNavItemDto) {
    return this.cms.createNav(dto);
  }

  @Patch('navigation/:id')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  updateNav(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateNavItemDto) {
    return this.cms.updateNav(id, dto);
  }

  @Delete('navigation/:id')
  @AdminRoute(PERMISSIONS.CONTENT_MANAGE)
  deleteNav(@Param('id', ParseUUIDPipe) id: string) {
    return this.cms.deleteNav(id);
  }

  @Get('settings')
  @AdminRoute(PERMISSIONS.SETTINGS_MANAGE)
  settings() {
    return this.cms.adminSettings();
  }

  @Get('settings/keys')
  @AdminRoute(PERMISSIONS.SETTINGS_MANAGE)
  settingKeys() {
    return SETTING_KEYS;
  }

  @Patch('settings')
  @AdminRoute(PERMISSIONS.SETTINGS_MANAGE)
  updateSettings(@Body() dto: UpdateSettingsDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cms.updateSettings(dto.values, admin.id);
  }
}
