import type { UserRecord } from '../../users/types/user-record.type.js';

// Adds the signed-in user to Express's Request type, for every file in the project.
declare module 'express-serve-static-core' {
  interface Request {
    /** Set by JwtAuthGuard: the signed-in user, or null on @Public({ optionalUser: true }) routes. */
    user?: UserRecord | null;
  }
}
