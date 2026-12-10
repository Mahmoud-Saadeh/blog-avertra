import type { RefreshToken } from '../../../generated/prisma/client.js';

export type NewRefreshToken = Pick<RefreshToken, 'tokenHash' | 'family' | 'userId' | 'expiresAt'>;
