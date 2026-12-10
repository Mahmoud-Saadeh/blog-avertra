import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from '@/features/auth';
import { baseApi } from './base-api';

/** A new store per browser session (and per test), never a module-level singleton. */
export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
