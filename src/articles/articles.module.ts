import { Module } from '@nestjs/common';
import { ArticlesService } from './articles.service';
import { ArticlesAdminController, ArticlesPublicController } from './articles.controller';

@Module({ controllers: [ArticlesPublicController, ArticlesAdminController], providers: [ArticlesService] })
export class ArticlesModule {}
