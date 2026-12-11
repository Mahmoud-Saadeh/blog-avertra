import { createAction } from '@reduxjs/toolkit';

/** Dispatched when a refresh fails. In store/ so the base query doesn't import the auth feature. */
export const sessionExpired = createAction('auth/sessionExpired');
