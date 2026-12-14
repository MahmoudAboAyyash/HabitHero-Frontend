import { randomUUID } from 'node:crypto'
import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const password = 'browser-test-only'

async function account(page, username, register) {
  await button(page, 'Anmelden').click()
  const dialog = page.getByRole('dialog')
  if (register) await button(dialog, 'Neues Konto').click()
  await dialog.getByLabel('Benutzername').fill(username)
  await dialog.getByLabel('Passwort').fill(password)
  await button(dialog, register ? 'Konto erstellen' : 'Anmelden').click()
  await expect(button(page, 'Abmelden')).toBeVisible()
}

async function createHabit(page) {
  await button(page, 'Neue Gewohnheit').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('z. B. Lesen').fill('Fitnessstudio')
  await button(dialog, '4').click()
  await button(dialog, 'Speichern').click()
  await expect(page.locator('.track b')).toHaveText('0 / 4')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await account(page, randomUUID().slice(0, 20), true)
  await createHabit(page)
})

test('weekly goal survives an edit and reload', async ({ page }) => {
  await button(page, 'Aktionen für Fitnessstudio').click()
  await button(page, 'Bearbeiten').click()
  const dialog = page.getByRole('dialog')
  await expect(button(dialog, '4')).toHaveAttribute('aria-pressed', 'true')
  await button(dialog, '7').click()
  await button(dialog, 'Speichern').click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.track b')).toHaveText('0 / 7')
})

test('check-in persists and undo restores progress', async ({ page }) => {
  const tick = button(page, 'Fitnessstudio: heute erledigt')
  await tick.click()
  await expect(tick).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.locator('.track b')).toHaveText('1 / 4')
  await tick.click()
  await expect(page.locator('.track b')).toHaveText('0 / 4')
})

test('delete removes the habit from storage', async ({ page }) => {
  await button(page, 'Aktionen für Fitnessstudio').click()
  page.once('dialog', dialog => dialog.accept())
  await button(page, 'Löschen').click()
  await expect(button(page, 'Fitnessstudio: heute erledigt')).toHaveCount(0)
  await page.reload()
  await expect(button(page, 'Neue Gewohnheit')).toBeVisible()
  await expect(button(page, 'Fitnessstudio: heute erledigt')).toHaveCount(0)
})

test('logout hides the private list and login restores it', async ({ page }) => {
  const username = await page.evaluate(() => JSON.parse(sessionStorage.getItem('habithero.session')).username)
  await button(page, 'Abmelden').click()
  await expect(button(page, 'Anmelden')).toBeVisible()
  await expect(button(page, 'Fitnessstudio: heute erledigt')).toHaveCount(0)
  await account(page, username, false)
  await expect(button(page, 'Fitnessstudio: heute erledigt')).toBeVisible()
})

test('completed filter follows today’s check-in', async ({ page }) => {
  const tick = button(page, 'Fitnessstudio: heute erledigt')
  await tick.click()
  await expect(tick).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /^Offen/ }).click()
  await expect(tick).toHaveCount(0)
  await page.getByRole('button', { name: /^Erledigt/ }).click()
  await expect(tick).toBeVisible()
})
