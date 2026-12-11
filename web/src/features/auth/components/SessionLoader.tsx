'use client';

import { useEffect } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { authApi } from '../api/auth-api';
import { noSessionFound } from '../auth.slice';
import { hasSessionHint } from '../session-hint';

/**
 * Settles who is signed in, after hydration: pages are static, so the server renders 'loading'.
 * Without the session hint there is nothing to ask; with it, GET /auth/me decides.
 */
export function SessionLoader() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!hasSessionHint()) {
      dispatch(noSessionFound());
      return;
    }
    const request = dispatch(authApi.endpoints.me.initiate());
    return () => request.unsubscribe();
  }, [dispatch]);

  return null;
}
