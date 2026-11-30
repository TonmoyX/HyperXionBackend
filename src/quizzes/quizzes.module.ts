import { Global, Module } from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { QuizzesAdminController, QuizzesPublicController } from './quizzes.controller';

@Global()
@Module({ controllers: [QuizzesPublicController, QuizzesAdminController], providers: [QuizzesService], exports: [QuizzesService] })
export class QuizzesModule {}
