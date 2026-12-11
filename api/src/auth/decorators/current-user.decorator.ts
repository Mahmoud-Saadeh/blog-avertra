import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserRecord } from '../../users/types/user-record.type.js';

/** The signed-in user, loaded by JwtAuthGuard (so not on @Public() routes). */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserRecord | undefined =>
    context.switchToHttp().getRequest<Request>().user,
);
