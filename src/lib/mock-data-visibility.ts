const STORAGE_KEY = 'mock_data_visible';

export function isMockDataVisible(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(STORAGE_KEY);
  return val !== 'false';
}

export function setMockDataVisible(visible: boolean): void {
  localStorage.setItem(STORAGE_KEY, String(visible));
}

export function toggleMockDataVisible(): boolean {
  const next = !isMockDataVisible();
  setMockDataVisible(next);
  return next;
}
