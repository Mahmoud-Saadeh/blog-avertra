import { SetMetadata } from '@nestjs/common';

export const PUBLIC_KEY = 'auth:public';

/** Opts a route, or a whole controller, out of JwtAuthGuard. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
