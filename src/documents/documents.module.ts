import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsAdminController, DocumentsPublicController } from './documents.controller';

@Module({ controllers: [DocumentsPublicController, DocumentsAdminController], providers: [DocumentsService] })
export class DocumentsModule {}
