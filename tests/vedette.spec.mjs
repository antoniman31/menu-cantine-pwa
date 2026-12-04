import { test, expect } from '@playwright/test';
import { open, pickDay, fakeApi, NOW, contrastFailures } from './helpers.mjs';

// Jeudi 3/12 (Maternelle) dans la fausse API : tarte (entrée), rôti et gratin veggie (deux plats),
// haricots verts (légumes), baguette (pain), yaourt (laitage), compote (dessert), fruit frais (goûter).

test('plat en vedette : deux plats séparés par « ou », légumes répétés sous chacun', async ({ page }) => {
  await open(page);
  const f = page.locator('.feature');
  await expect(f.locator('.svc-title')).toHaveText('Plat · midi');
  const mains = f.locator('.dish.main');
  await expect(mains).toHaveCount(2);
  await expect(mains.nth(0)).toContainText('Roti de veau');
  await expect(mains.nth(1)).toContainText('Gratin de pates veggie');
  await expect(f.locator('li.ou')).toHaveCount(1);
  await expect(f.locator('li.ou')).toHaveText('ou');
  // Ordre : plat 1, ses légumes, « ou », plat 2, ses légumes (puis le pain).
  const ordre = await f.locator('li').evaluateAll(els => els.map(e => e.classList.contains('ou') ? 'ou' : (e.querySelector('.dish')?.className.split(' ')[1] || '?')));
  expect(ordre.slice(0, 5)).toEqual(['main', 'side', 'ou', 'main', 'side']);
  await expect(f.locator('.dish.side')).toHaveText([/^\+ Haricots verts/, /^\+ Haricots verts/]);
  const [a, b] = await mains.evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(b.top).toBeGreaterThanOrEqual(a.bottom - 1);   // empilés, pas côte à côte
});

test('un seul plat : pas de « ou », légumes une seule fois', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  await expect(page.locator('.feature .dish.main')).toHaveCount(1);
  await expect(page.locator('.feature li.ou')).toHaveCount(0);
});

test('fiche : un bloc par service, dans l’ordre entrée, plat, dessert, goûter', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day .svc-title')).toHaveText(['Entrée', 'Plat · midi', 'Dessert', 'Goûter']);
  const blocs = await page.locator('.day .svc').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  expect(blocs).toHaveLength(4);
  for (let i = 1; i < blocs.length; i++) expect(blocs[i].top).toBeGreaterThanOrEqual(blocs[i - 1].bottom - 1);   // ni chevauchés
  const seps = await page.locator('.day .svc').evaluateAll(els => els.slice(1).map(e => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 || parseFloat(s.marginTop) >= 4; }));
  expect(seps).toEqual([true, true, true]);                                       // séparés par un filet ou une marge
  await expect(page.locator('.svc').nth(0).locator('.dish')).toHaveText([/Tarte au fromage/]);
});

test('le pain suit le plat, le laitage accompagne le dessert', async ({ page }) => {
  await open(page);
  const plat = page.locator('.svc.feature');
  await expect(plat.locator('.dish.item')).toContainText('Pain');
  await expect(plat.locator('.dish.item')).toContainText('Baguette');
  const dessert = page.locator('.svc.dessert');
  await expect(dessert.locator('.dish')).toHaveCount(2);
  await expect(dessert.locator('.dish').nth(0)).toContainText('Compote de pommes');
  await expect(dessert.locator('.dish').nth(1)).toContainText('Laitage');
  await expect(dessert.locator('.dish').nth(1)).toContainText('Yaourt nature');
});

test('mention « Allergènes indicatifs » en bas de la fiche, en permanence, plus dans l’en-tête', async ({ page }) => {
  await open(page);
  await expect(page.locator('header')).not.toContainText('Allergènes indicatifs');
  const m = page.locator('.day .mention');
  await expect(m).toHaveText('Allergènes indicatifs : en cas de doute, demande à la cantine.');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));   // en bas de page, le pied collé est à sa place naturelle, sous les blocs
  const bas = await page.locator('.day').evaluate(d => {
    const r = s => d.querySelector(s).getBoundingClientRect().bottom;
    return { mention: r('.mention'), carte: d.getBoundingClientRect().bottom, dernier: Math.max(...[...d.querySelectorAll('.svc, .alg-sum')].map(e => e.getBoundingClientRect().bottom)) };
  });
  expect(bas.mention).toBeGreaterThanOrEqual(bas.dernier);   // sous tout le reste
  await pickDay(page, /vendredi 4/);
  await expect(page.locator('.day .mention')).toBeVisible();   // toujours là sur un autre jour
});

test('carte du jour pleine hauteur : remplit l’écran, plat en grand, allergènes du midi au pied', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));   // en bas de page, le pied collé est à sa place naturelle, sous les blocs
  const m = await page.evaluate(() => ({
    carte: document.querySelector('.day').getBoundingClientRect().bottom,
    haut: innerHeight,
    pied: document.querySelector('.alg-sum').getBoundingClientRect().top,
    dernierBloc: Math.max(...[...document.querySelectorAll('.day .svc')].map(e => e.getBoundingClientRect().bottom)),
    nom: parseFloat(getComputedStyle(document.querySelector('.dish.main .name')).fontSize),
    item: parseFloat(getComputedStyle(document.querySelector('.dish.item .name')).fontSize)
  }));
  expect(m.carte).toBeGreaterThanOrEqual(m.haut - 24);          // la carte va jusqu'en bas de l'écran
  expect(m.pied).toBeGreaterThanOrEqual(m.dernierBloc);         // le pied (allergènes, mention) est sous les blocs
  expect(m.nom).toBeGreaterThan(m.item);                        // nom du plat plus grand que le reste
  expect(m.item).toBeGreaterThanOrEqual(14);                    // mais tout reste lisible sur téléphone (14 px au moins)
});

test('texte à 200 % : la fiche grandit et la page défile au lieu de couper', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollHeight, h: innerHeight, largeur: document.documentElement.scrollWidth <= innerWidth, bas: document.querySelector('.day .mention').getBoundingClientRect().bottom + scrollY, carte: document.querySelector('.day').getBoundingClientRect().bottom + scrollY }));
  expect(m.largeur).toBe(true);
  expect(m.scroll).toBeGreaterThan(m.h);
  expect(m.bas).toBeLessThanOrEqual(m.carte);   // la mention reste dans la carte
});

test('allergènes du midi : une ligne qui n’apparaît qu’une fois la composition chargée', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toHaveText('Allergènes du midi : Œuf, Lait, Gluten');
});

test('sans composition, pas de ligne d’allergènes du midi (rien ne laisse croire « aucun allergène »)', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await fakeApi(page);
  await page.route('**/denrees-extrait-de-datameal/**', r => r.abort());
  await page.goto('./');
  await expect(page.locator('.feature')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator('.alg-sum')).toBeHidden();
});

test('goûter en bas de la fiche, après le midi', async ({ page }) => {
  await open(page);
  const titres = await page.locator('.day .svc-title').allTextContents();
  expect(titres.at(-1)).toBe('Goûter');
  await expect(page.locator('.day .svc.gouter')).toHaveCount(1);
});

test('pastille « Végétarien » déduite du libellé, indicative dans le volet', async ({ page }) => {
  await open(page);
  const veg = page.locator('.dish', { hasText: 'Gratin' }).locator('.t.v');
  await expect(veg).toHaveText('Végétarien');
  await expect(veg.locator('svg')).toHaveCount(1);
  await expect(page.locator('.dish', { hasText: 'Roti' }).locator('.t.v')).toHaveCount(0);
  await expect(page.locator('.dish', { hasText: 'Gratin' }).locator('.t.l')).toHaveText('Bio');   // la composition ne l’efface pas
  await expect(veg).toHaveCount(1);
  await page.locator('.dish', { hasText: 'Gratin' }).click();
  await expect(page.locator('#sheet').getByText('Végétarien : déduit du libellé, indicatif')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.dish', { hasText: 'Roti' }).click();
  await expect(page.locator('#sheet').getByText('Végétarien : déduit du libellé, indicatif')).toBeHidden();
});

for (const scheme of ['light', 'dark']) {
  test(`vedette et tuiles : 48 px et contraste en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.alg-sum')).toBeVisible();
    const small = await page.locator('.dish').evaluateAll(els => els.map(e => e.getBoundingClientRect()).filter(r => r.height < 48 || r.width < 48).length);
    expect(small).toBe(0);
    expect(await contrastFailures(page)).toEqual([]);
  });
}

test('pastilles d’allergènes : une couleur par famille, trois allergènes de la tarte bien distincts', async ({ page }) => {
  await open(page);
  const tags = page.locator('.dish', { hasText: 'Tarte' }).locator('.t.a');
  await expect(tags).toHaveText(['Œuf', 'Lait', 'Gluten']);
  const fonds = await tags.evaluateAll(els => els.map(e => getComputedStyle(e).backgroundColor));
  expect(new Set(fonds).size).toBe(3);
  const neutre = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--alg-bg').trim());
  expect(neutre).not.toBe('');
  // Familles : même couleur à l'intérieur, différente entre elles.
  const cl = await page.evaluate(() => Object.fromEntries(['Arachide', 'Fruits à coque', 'Sésame', 'Poisson', 'Crustacés', 'Mollusques', 'Soja', 'Lupin', 'Céleri', 'Moutarde', 'Gluten', 'Lait', 'Œuf', 'Sulfites'].map(v => [v, algTag(v).className])));
  expect(new Set([cl['Arachide'], cl['Fruits à coque'], cl['Sésame']]).size).toBe(1);
  expect(new Set([cl['Poisson'], cl['Crustacés'], cl['Mollusques']]).size).toBe(1);
  expect(cl['Soja']).toBe(cl['Lupin']);
  expect(cl['Céleri']).toBe(cl['Moutarde']);
  expect(new Set(['Arachide', 'Poisson', 'Soja', 'Céleri', 'Gluten', 'Lait', 'Œuf', 'Sulfites'].map(v => cl[v])).size).toBe(8);
});

test('fiche : titre du service au-dessus, plats dessous (un bloc par service)', async ({ page }) => {
  await open(page);
  const x = await page.locator('.day .svc').evaluateAll(els => els.map(e => { const t = e.querySelector('.svc-title').getBoundingClientRect(), d = e.querySelector('.dish').getBoundingClientRect(); return t.bottom <= d.top + 1; }));
  for (const v of x) expect(v).toBe(true);
});

test('téléphone 384×832 : allergènes et mention visibles sans défiler (le pied est collé ; la fiche peut défiler depuis le retour à la police d’origine, choix d’Antoni)', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();
  const m = await page.evaluate(() => ({ page: document.documentElement.scrollHeight, h: innerHeight, mention: document.querySelector('.mention').getBoundingClientRect().bottom, alg: document.querySelector('.alg-sum').getBoundingClientRect().bottom }));
  // Plus d'exigence « page ≤ écran » : Antoni a repris l'ancienne police (plus grande), la fiche défile un peu ; le pied sticky garde allergènes et mention à l'écran.
  expect(m.alg).toBeLessThanOrEqual(m.h);
  expect(m.mention).toBeLessThanOrEqual(m.h);
});

test('pied collé en bas : allergènes et mention restent visibles quand la fiche dépasse l’écran (texte à 200 %)', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.locator('.foot').evaluate(e => getComputedStyle(e).position)).toBe('sticky');
  const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollHeight, h: innerHeight, bas: document.querySelector('.foot').getBoundingClientRect().bottom }));
  expect(m.scroll).toBeGreaterThan(m.h);          // la page défile bien
  expect(m.bas).toBeLessThanOrEqual(m.h + 1);     // mais le pied est à l'écran sans défiler
});

// Antoni : la fiche ne doit pas coller aux jours ni au bas de la page : 16 px de chaque côté (mesuré : 12 px en haut avant).
test('fiche : 16 px entre les jours et la fiche, et entre la fiche et le bas de la page', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  const haut = await page.evaluate(() => document.querySelector('.day').getBoundingClientRect().top - Math.max(...[...document.querySelectorAll('#days [role=tab]')].map(e => e.getBoundingClientRect().bottom)));
  expect(haut).toBeGreaterThanOrEqual(16);
  // Mesuré sur le cadre de <main> : scrollHeight est arrondi à l'entier (15,56 vu en CI), ce qui faussait la mesure.
  const bas = await page.evaluate(() => document.querySelector('main').getBoundingClientRect().bottom - document.querySelector('.day').getBoundingClientRect().bottom);
  expect(bas).toBeGreaterThanOrEqual(16);
});

test('semaine sans menu : la mention « Allergènes indicatifs » reste affichée sous le message', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 4; i++) await page.locator('#next').click();   // bien au-delà des semaines de la fausse API
  await expect(page.locator('main .msg')).toContainText('Aucun menu publié');
  await expect(page.locator('main .mention')).toHaveText('Allergènes indicatifs : en cas de doute, demande à la cantine.');
});
