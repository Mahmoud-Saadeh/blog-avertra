import type { ApiErrorBody } from '@blog/shared';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

type QueryError = FetchBaseQueryError | SerializedError | undefined;

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return typeof data === 'object' && data !== null && 'error' in data;
}

/** The API's error body, when the server answered with one. */
export function apiError(error: QueryError): ApiErrorBody['error'] | undefined {
  if (error && 'status' in error && isApiErrorBody(error.data)) return error.data.error;
  return undefined;
}

/** A message that can be shown to the user for any failed request. */
export function errorMessage(error: QueryError, fallback = 'Something went wrong. Try again.') {
  if (error && 'status' in error && error.status === 'FETCH_ERROR') {
    return 'Cannot reach the server. Check your connection.';
  }
  return apiError(error)?.message ?? fallback;
}
