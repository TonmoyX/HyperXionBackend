import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import { RequestContext } from '../context/request-context';

interface ErrorBody {
  code: string;
  message: string;
  details: unknown[];
}

/** Maps every error to the standard `{ error: { code, message, details, requestId } }` envelope. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpError');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.resolve(exception);
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(status).json({ error: { ...body, requestId: RequestContext.requestId() } });
  }

  private resolve(e: unknown): { status: number; body: ErrorBody } {
    if (e instanceof ThrottlerException) {
      return { status: 429, body: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.', details: [] } };
    }
    if (e instanceof HttpException) {
      const status = e.getStatus();
      const r = e.getResponse() as string | Record<string, unknown>;
      if (typeof r === 'object' && typeof r.code === 'string') {
        return { status, body: { code: r.code, message: String(r.message), details: (r.details as unknown[]) ?? [] } };
      }
      // class-validator output from ValidationPipe
      if (typeof r === 'object' && Array.isArray(r.message)) {
        return {
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          body: { code: 'VALIDATION_ERROR', message: 'The submitted information is invalid.', details: r.message },
        };
      }
      const message = typeof r === 'string' ? r : String(r.message ?? e.message);
      return { status, body: { code: codeForStatus(status), message, details: [] } };
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      switch (e.code) {
        case 'P2002':
          return {
            status: 409,
            body: { code: 'CONFLICT', message: 'A record with the same unique value already exists.', details: [e.meta?.target ?? null] },
          };
        case 'P2025':
          return { status: 404, body: { code: 'NOT_FOUND', message: 'Record not found.', details: [] } };
        case 'P2003':
          return { status: 409, body: { code: 'CONFLICT', message: 'Related record constraint failed.', details: [e.meta?.field_name ?? null] } };
        case 'P2004':
          return { status: 422, body: { code: 'VALIDATION_ERROR', message: 'A database constraint was violated.', details: [] } };
      }
    }
    if (e instanceof Prisma.PrismaClientUnknownRequestError || e instanceof Prisma.PrismaClientKnownRequestError) {
      const msg = e.message;
      if (msg.includes('23514') || msg.includes('violates check constraint')) {
        const m = msg.match(/check constraint \\?"([\w]+)\\?"/);
        return { status: 422, body: { code: 'VALIDATION_ERROR', message: 'A data constraint was violated.', details: m ? [m[1]] : [] } };
      }
    }
    return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.', details: [] } };
  }
}

function codeForStatus(status: number): string {
  switch (status) {
    case 400:
    case 422:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHENTICATED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 413:
      return 'PAYLOAD_TOO_LARGE';
    case 429:
      return 'RATE_LIMITED';
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'ERROR';
  }
}
