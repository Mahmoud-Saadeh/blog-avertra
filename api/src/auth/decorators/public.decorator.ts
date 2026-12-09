import { SetMetadata } from '@nestjs/common';
import type { PublicOptions } from '../interfaces/public-options.interface.js';

export const PUBLIC_KEY = 'auth:public';

/** Every route requires a signed-in user unless marked @Public(), on the handler or the controller. */
export const Public = (options: PublicOptions = {}) => SetMetadata(PUBLIC_KEY, options);
