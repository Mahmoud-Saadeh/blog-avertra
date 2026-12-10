import type { PublicUser } from '@blog/shared';
import { createSlice, isAnyOf } from '@reduxjs/toolkit';
import { sessionExpired } from '@/store/session-expired';
import { authApi } from './api/auth-api';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthState {
  user: PublicUser | null;
  /** 'loading' until GET /auth/me answers, so the UI doesn't flash the signed-out state. */
  status: AuthStatus;
}

const initialState: AuthState = { user: null, status: 'loading' };
const signedOut: AuthState = { user: null, status: 'anonymous' };

const { me, login, register, logout } = authApi.endpoints;

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** No session hint cookie: the visitor never signed in (or signed out), no need to ask. */
    noSessionFound: () => signedOut,
  },
  extraReducers: (builder) => {
    builder
      .addCase(sessionExpired, () => signedOut)
      .addMatcher(logout.matchFulfilled, () => signedOut)
      .addMatcher(logout.matchRejected, () => signedOut)
      .addMatcher(me.matchRejected, (state, action) => {
        // A cancelled duplicate request says nothing about the session.
        return action.meta.condition ? state : signedOut;
      })
      .addMatcher(
        isAnyOf(me.matchFulfilled, login.matchFulfilled, register.matchFulfilled),
        (_, action) => ({ user: action.payload, status: 'authenticated' }),
      );
  },
  selectors: {
    selectCurrentUser: (state) => state.user,
    selectAuthStatus: (state) => state.status,
  },
});

export const { noSessionFound } = authSlice.actions;
export const { selectCurrentUser, selectAuthStatus } = authSlice.selectors;
export const authReducer = authSlice.reducer;
