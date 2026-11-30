import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from '@nestjs/common';
import { map, Observable } from 'rxjs';
import { RequestContext } from '../context/request-context';
import { Paginated } from './paginated';
import { RAW_RESPONSE } from '../decorators/raw-response.decorator';
import { Reflector } from '@nestjs/core';

/** Wraps every successful response in the standard `{ data, meta }` envelope. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const raw = this.reflector.getAllAndOverride<boolean>(RAW_RESPONSE, [ctx.getHandler(), ctx.getClass()]);
    return next.handle().pipe(
      map((body) => {
        if (raw || body instanceof StreamableFile) return body;
        const requestId = RequestContext.requestId();
        if (body instanceof Paginated) {
          return {
            data: serialize(body.items),
            meta: {
              requestId,
              page: body.page,
              limit: body.limit,
              total: body.total,
              totalPages: Math.max(1, Math.ceil(body.total / body.limit)),
              ...(body.extra ? serialize(body.extra) : {}),
            },
          };
        }
        return { data: serialize(body ?? null), meta: { requestId } };
      }),
    );
  }
}

/** Converts BigInt / Prisma Decimal into JSON-safe values. */
export function serialize<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_k, v) => {
      if (typeof v === 'bigint') return Number(v);
      return v;
    }),
  );
}
