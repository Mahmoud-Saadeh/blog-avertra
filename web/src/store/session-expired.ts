import { createAction } from '@reduxjs/toolkit';

/**
 * Dispatched by the base query when the refresh token is rejected. Lives in store/ so the
 * base query doesn't import the auth feature (the auth API itself depends on the base query).
 */
export const sessionExpired = createAction('auth/sessionExpired');
