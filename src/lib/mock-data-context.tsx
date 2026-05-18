'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

const STORAGE_KEY = 'mock_data_visible';

interface MockDataContextValue {
  visible: boolean;
  setVisible: (v: boolean) => void;
  toggle: () => void;
}

const MockDataContext = createContext<MockDataContextValue>({
  visible: true,
  setVisible: () => {},
  toggle: () => {},
});

function readStorage(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(STORAGE_KEY) !== 'false';
}

export function MockDataProvider({ children }: { children: ReactNode }) {
  const [visible, setVisibleState] = useState(true);

  useEffect(() => {
    setVisibleState(readStorage());

    const handler = () => setVisibleState(readStorage());
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const setVisible = useCallback((v: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(v));
    setVisibleState(v);
    window.dispatchEvent(new Event('storage'));
  }, []);

  const toggle = useCallback(() => {
    setVisible(!visible);
  }, [visible, setVisible]);

  return (
    <MockDataContext.Provider value={{ visible, setVisible, toggle }}>
      {children}
    </MockDataContext.Provider>
  );
}

export function useMockDataVisible() {
  return useContext(MockDataContext);
}
