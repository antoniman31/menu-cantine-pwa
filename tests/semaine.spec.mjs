import { test, expect } from '@playwright/test';
import { open, pickDay, contrastFailures } from './helpers.mjs';

test('numéro de semaine ISO au-dessus des dates : 49, puis 48, 50, 53 et 1 au changement d’année', async ({ page }) => {
  await open(page);                                              // jeudi 3/12/2026
  await expect(page.locator('#semnum')).toHaveText('Semaine 49');
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  const [n, w] = await page.evaluate(() => ['#semnum', '#week'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  expect(n.bottom).toBeLessThanOrEqual(w.top + 1);               // au-dessus, pas à côté
  await page.locator('#prev').click();
  await expect(page.locator('#semnum')).toHaveText('Semaine 48');
  for (let i = 0; i < 6; i++) await page.locator('#next').click();   // 30 nov. + 5 semaines = 28 déc. (53), puis 4 janv. 2027
  await expect(page.locator('#week')).toHaveText('4 janv. – 8 janv.');
  await expect(page.locator('#semnum')).toHaveText('Semaine 1');
  await page.locator('#prev').click();
  await expect(page.locator('#week')).toHaveText('28 déc. – 1 janv.');
  await expect(page.locator('#semnum')).toHaveText('Semaine 53');   // 2026 compte 53 semaines ISO
});

test('numéro de semaine : la ligne des flèches garde ses 48 px', async ({ page }) => {
  await open(page);
  const h = await page.locator('#weeknav .row').evaluate(r => r.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(48);
  expect(h).toBeLessThanOrEqual(56);
});

test('« Aujourd’hui » : caché sur le jour courant, visible quand on s’éloigne, ramène au jour courant', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  await open(page);
  const btn = page.locator('#retour');
  await expect(btn).toBeHidden();
  await page.locator('#next').click();                            // autre semaine
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText('Aujourd’hui');
  await expect(btn).toHaveAccessibleName('Revenir à aujourd’hui');   // contient le texte visible
  expect(await btn.locator('path').getAttribute('d')).toBe(ref.today);
  const [b, pied] = [await btn.boundingBox(), await page.locator('.foot').boundingBox().catch(() => null)];
  expect(b.height).toBeGreaterThanOrEqual(48);
  expect(b.y + b.height).toBeLessThanOrEqual(832);
  if (pied) expect(b.y + b.height).toBeLessThanOrEqual(pied.y + 1);   // ne recouvre pas les allergènes du pied
  if (pied) expect(pied.y - (b.y + b.height)).toBeLessThanOrEqual(6);   // et reste le plus bas possible (4 px au-dessus du pied)
  await btn.click();
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/jeudi 3/);
  await expect(btn).toBeHidden();
  await expect(page.getByRole('tab', { selected: true })).toBeFocused();   // le focus ne se perd pas
});

test('« Aujourd’hui » : aussi quand on change de jour dans la semaine en cours', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/jeudi 3/);
  await expect(page.locator('#retour')).toBeHidden();
});

test('« Aujourd’hui » : le week-end, la vue d’ouverture (semaine suivante) compte comme « aujourd’hui »', async ({ page }) => {
  await open(page, { now: '2026-12-05T10:00:00+01:00' });          // samedi
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(page.locator('#retour')).toBeHidden();
  await page.locator('#next').click();
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
});

test('« Aujourd’hui » : au défilement le texte glisse vers la droite et il ne reste que l’icône, texte de retour en haut', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: 'body { min-height: 3000px !important; }' });   // une page assez haute pour défiler
  await page.locator('#next').click();
  const btn = page.locator('#retour');
  await expect(btn).toBeVisible();
  await expect(btn).not.toHaveClass(/reduit/);
  const large = (await btn.boundingBox()).width;
  const duree = await btn.locator('span').evaluate(e => getComputedStyle(e).transitionDuration);
  expect(parseFloat(duree)).toBeGreaterThan(0);                     // animé, pas un saut
  await page.evaluate(() => window.scrollTo(0, 200));
  await expect(btn).toHaveClass(/reduit/);
  await expect.poll(async () => (await btn.boundingBox()).width).toBeLessThan(60);   // l'icône seule
  const [petit, texte] = [await btn.boundingBox(), await btn.locator('span').boundingBox()];
  expect(petit.width).toBeGreaterThanOrEqual(48);
  expect(petit.height).toBeGreaterThanOrEqual(48);
  expect(texte === null || texte.width < 2).toBe(true);
  expect(large).toBeGreaterThan(petit.width + 40);
  await expect(btn).toHaveAccessibleName('Revenir à aujourd’hui');     // le nom reste complet pour les lecteurs d'écran
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(btn).not.toHaveClass(/reduit/);
  await expect.poll(async () => (await btn.boundingBox()).width).toBeGreaterThan(petit.width + 40);
});

test('« Aujourd’hui » : animations coupées quand le système demande de les réduire', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.locator('#next').click();
  const duree = await page.locator('#retour span').evaluate(e => getComputedStyle(e).transitionDuration);
  expect(parseFloat(duree)).toBe(0);
});

// Pastille « Suite » : dit qu'il reste de la fiche sous l'écran (la fiche défile avec la police d'origine).
test('« Suite » : visible tant qu’il reste de la fiche, un appui défile jusqu’au bas, puis elle disparaît', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  await open(page);
  await page.addStyleTag({ content: 'body { min-height: 3000px !important; }' });   // la fiche de test tient à l'écran : on force un dépassement
  const btn = page.locator('#suite');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText('Suite');
  expect(await btn.locator('path').getAttribute('d')).toBe(ref.expand_more);
  const b = await btn.boundingBox(), pied = await page.locator('.foot').boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(48);
  expect(b.y + b.height).toBeLessThanOrEqual(pied.y + 1);            // ne recouvre pas le pied
  const r = await page.locator('#retour').boundingBox().catch(() => null);
  if (r) expect(b.x + b.width).toBeLessThanOrEqual(r.x);             // ni « Aujourd’hui »
  await btn.click();
  await expect(btn).toBeHidden();
  expect(await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4)).toBe(true);
});

test('« Suite » : absente quand toute la fiche tient à l’écran', async ({ page }) => {
  await open(page);
  await expect(page.locator('.foot')).toBeVisible();
  const tient = await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 4);
  if (tient) await expect(page.locator('#suite')).toBeHidden();
  else await expect(page.locator('#suite')).toBeVisible();   // le cas dépend de la police : dans les deux cas la pastille doit dire vrai
});

for (const scheme of ['light', 'dark']) {
  test(`« Suite » : contraste du texte ≥ 4,5:1 en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await page.addStyleTag({ content: 'body { min-height: 3000px !important; }' });
    await expect(page.locator('#suite')).toBeVisible();
    expect(await contrastFailures(page)).toEqual([]);
  });
}
