import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { QuizAttemptsService } from './quiz-attempts.service';
import { StartAttemptDto, SubmitAttemptDto } from './dto/attempt.dto';

@ApiTags('public: quizzes')
@Controller()
export class QuizAttemptsController {
  constructor(private readonly attempts: QuizAttemptsService) {}

  @Post('quizzes/:id/attempts')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  start(@Param('id', ParseUUIDPipe) id: string, @Body() dto: StartAttemptDto) {
    return this.attempts.start(id, dto);
  }

  @Post('quiz-attempts/:id/submit')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiHeader({ name: 'x-attempt-token', required: true })
  submit(@Param('id', ParseUUIDPipe) id: string, @Headers('x-attempt-token') token: string | undefined, @Body() dto: SubmitAttemptDto) {
    return this.attempts.submit(id, token, dto);
  }

  @Get('quiz-attempts/:id/result')
  @ApiHeader({ name: 'x-attempt-token', required: true })
  result(@Param('id', ParseUUIDPipe) id: string, @Headers('x-attempt-token') token: string | undefined) {
    return this.attempts.result(id, token);
  }
}
