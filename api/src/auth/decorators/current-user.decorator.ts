import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserRecord } from '../../users/types/user-record.type.js';

/**
 * The signed-in user, loaded from the database by JwtAuthGuard on this request.
 * On @Public({ optionalUser: true }) routes it can be null.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserRecord | null =>
    context.switchToHttp().getRequest<Request>().user ?? null,
);
