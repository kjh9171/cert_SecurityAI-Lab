import { test, expect } from '@playwright/test';

test.describe('CERTLAB AI Inc. E2E 테스트', () => {
  test.setTimeout(120000);

  test('랜딩 페이지 로드', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/CERTLAB/);
    await expect(page.locator('text=CERTLAB AI Inc.').first()).toBeVisible({ timeout: 30000 });
  });

  test('헤더 네비게이션 작동', async ({ page }) => {
    await page.goto('/');
    await page.click('text=데모 체험', { timeout: 30000 });
    await expect(page).toHaveURL(/\/demo/);
  });

  test('로그인 페이지 접근', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Security Portal' })).toBeVisible({ timeout: 30000 });
  });

  test('회원가입 페이지 접근', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: '회원가입' })).toBeVisible({ timeout: 30000 });
  });

  test('요금제 섹션 표시', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#pricing')).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole('heading', { name: 'FREE' })).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole('heading', { name: 'STANDARD' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'PREMIUM' })).toBeVisible();
  });

  test('데모 페이지 취약점 샘플 표시', async ({ page }) => {
    await page.goto('/demo');
    await expect(page.locator('text=취약점')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('text=647개')).toBeVisible();
  });
});