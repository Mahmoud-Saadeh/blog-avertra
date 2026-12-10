/** Everything an access token carries: the user id only (the rest is read from the database). */
export interface AccessTokenClaims {
  sub: string;
}
