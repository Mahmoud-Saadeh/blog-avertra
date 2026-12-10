'use client';

import { type ReactNode, useState } from 'react';
import { Provider } from 'react-redux';
import { makeStore } from './store';

export function StoreProvider({ children }: { children: ReactNode }) {
  // Lazy state: the store is created once per mount, not on every render.
  const [store] = useState(makeStore);
  return <Provider store={store}>{children}</Provider>;
}
