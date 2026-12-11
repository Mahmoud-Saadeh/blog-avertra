import type { UserRecord } from '../../users/types/user-record.type.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by JwtAuthGuard on routes that need a signed-in user. */
    user?: UserRecord;
  }
}
