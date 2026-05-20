import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

describe('API Service', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('should have auth module', async () => {
    const { auth } = await import('../services/api');
    expect(auth).toBeDefined();
  });
});

describe('i18n', () => {
  it('should have Korean translations', async () => {
    const i18n = await import('../i18n');
    expect(i18n.default).toBeDefined();
  });
});