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

export function MockDataProvider({ children }: { children: ReactNode }) {
  const [visible, setVisibleState] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    setVisibleState(stored !== 'false');
  }, []);

  const setVisible = useCallback((v: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(v));
    setVisibleState(v);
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
