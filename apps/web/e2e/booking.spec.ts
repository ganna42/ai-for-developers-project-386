import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

let typeId = '';
let typeName = '';

test('owner creates a meeting type', async ({ page }) => {
  typeId = `e2e-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  typeName = `E2E Знакомство ${typeId}`;

  await page.goto('/admin/meeting-types');
  await expect(page.getByRole('heading', { name: 'Типы событий' })).toBeVisible();

  await page.getByRole('textbox', { name: 'id', exact: true }).fill(typeId);
  await page.getByRole('textbox', { name: 'Название', exact: true }).fill(typeName);
  await page.getByRole('textbox', { name: 'Описание', exact: true }).fill('Короткий звонок для E2E');
  await page.getByRole('textbox', { name: 'Длительность, минут', exact: true }).fill('30');
  await page.getByRole('button', { name: 'Создать тип' }).click();

  await expect(page.getByText(typeName)).toBeVisible();
});

test('guest books a slot and owner sees the upcoming meeting', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Записаться' }).click();
  await expect(page).toHaveURL(/\/booking$/);

  await page.getByRole('link', { name: new RegExp(typeName) }).click();
  await expect(page).toHaveURL(new RegExp(`/booking/${typeId}$`));
  await expect(page.getByRole('heading', { name: typeName })).toBeVisible();

  const enabledDay = page.locator('button[aria-label]:not([disabled])').first();
  await expect(enabledDay).toBeVisible();
  await enabledDay.click();

  const firstSlot = page.getByRole('button', { name: /^\d{2}:\d{2}–\d{2}:\d{2}$/ }).first();
  await expect(firstSlot).toBeVisible();
  await firstSlot.click();

  await page.getByRole('button', { name: 'Забронировать' }).click();

  await expect(page.getByRole('heading', { name: 'Вы записаны' })).toBeVisible();
  await expect(page.getByText(typeName)).toBeVisible();
  await expect(page.getByText(/\d{1,2}\s+[а-я]+\s+\d{4}/)).toBeVisible();
  await expect(page.getByText(/\d{2}:\d{2}–\d{2}:\d{2}\s+\(Europe\/Moscow\)/)).toBeVisible();
  await page.getByRole('link', { name: 'На главную' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/admin/bookings');
  await expect(page.getByRole('heading', { name: 'Предстоящие встречи' })).toBeVisible();
  await expect(page.getByText(typeName)).toBeVisible();
  await expect(page.getByText('30 мин')).toBeVisible();
});
