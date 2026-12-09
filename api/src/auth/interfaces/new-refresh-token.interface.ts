export interface NewRefreshToken {
  tokenHash: string;
  family: string;
  userId: string;
  expiresAt: Date;
}
