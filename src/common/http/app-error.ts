import { HttpException, HttpStatus } from '@nestjs/common';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'CSRF_INVALID'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'MFA_REQUIRED'
  | 'MFA_SETUP_REQUIRED'
  | 'INVALID_STATE'
  | 'ATTEMPT_EXPIRED'
  | 'ATTEMPT_LIMIT_REACHED'
  | 'UPLOAD_INVALID'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL_ERROR';

/** Application error with a stable machine-readable code. */
export class AppError extends HttpException {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
    public readonly details: unknown[] = [],
  ) {
    super({ code, message, details }, status);
  }

  static notFound(entity = 'Resource') {
    return new AppError('NOT_FOUND', `${entity} not found.`, HttpStatus.NOT_FOUND);
  }
  static validation(message: string, details: unknown[] = []) {
    return new AppError('VALIDATION_ERROR', message, HttpStatus.UNPROCESSABLE_ENTITY, details);
  }
  static conflict(message: string) {
    return new AppError('CONFLICT', message, HttpStatus.CONFLICT);
  }
  static invalidState(message: string) {
    return new AppError('INVALID_STATE', message, HttpStatus.CONFLICT);
  }
  static unauthenticated(message = 'Authentication required.') {
    return new AppError('UNAUTHENTICATED', message, HttpStatus.UNAUTHORIZED);
  }
  static forbidden(message = 'You do not have permission to perform this action.') {
    return new AppError('FORBIDDEN', message, HttpStatus.FORBIDDEN);
  }
}
