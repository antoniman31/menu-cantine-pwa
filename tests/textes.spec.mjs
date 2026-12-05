import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Textes raccourcis (relecture du 05/12/2026) : chaque message garde « ce qui s'est passé + comment corriger » en une phrase.

test('erreur de chargement : une phrase courte', async ({ page }) => {
  await open(page, { fail: true });
  await expect(page.locator('main .msg')).toHaveText('Impossible de charger le menu : vérifie ta connexion, puis touche « Réessayer ».');
});

test('stockage refusé pour un choix : message court', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('plein', 'QuotaExceededError'); }; });
  await open(page);
  await page.getByRole('radio', { name: 'Primaire' }).check();
  await expect(page.locator('#banner')).toHaveText('Choix non mémorisé : stockage du navigateur indisponible ou plein.');
});

test('recherche : consigne courte avec le nombre de semaines gardées', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await page.locator('#open-search').click();
  await expect(page.locator('#q-info')).toHaveText(/^Tape 2 lettres au moins\. \d+ semaines? gardées? sur cet appareil\.$/);
});

test('Réglages et volet : notes raccourcies', async ({ page }) => {
  await open(page);
  await page.locator('#open-settings').click();
  const notes = page.locator('#settings .note');
  await expect(notes.filter({ hasText: 'Illimité' })).toHaveText('« Illimité » garde tout, jusqu’à 2 000 réponses (les plus anciennes partent d’abord).');
  await expect(notes.filter({ hasText: 'Source' })).toHaveText('Source : Toulouse Métropole open data. Seul cet appareil garde les menus passés.');
  await page.keyboard.press('Escape');
  await page.locator('.dish').first().click();
  await expect(page.locator('#sheet .note')).toHaveText('Source : Toulouse Métropole open data. Allergènes et labels déduits des ingrédients.');
});

test('historique : stockage refusé, messages courts', async ({ page }) => {
  await page.addInitScript(() => {
    const open = caches.open.bind(caches); let n = 0;
    caches.open = async nom => { if (++n > 0 && window.__casse) throw new Error('refusé'); return open(nom); };
    caches.delete = async () => { throw new Error('refusé'); };
  });
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await page.locator('#open-settings').click();
  await page.locator('#vider').click();
  await page.locator('#vider').click();
  await expect(page.locator('#stock')).toHaveText('Impossible de vider : stockage refusé. Réessaie.');
  await page.evaluate(() => { window.__casse = true; });
  await page.locator('#hist').selectOption('7');
  await expect(page.locator('#stock')).toHaveText('Historique indisponible : stockage refusé. Libère de la place.');
});
