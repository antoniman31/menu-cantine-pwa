import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Réglages : les contrôles de 48 px (boutons, liste, cases) ne se touchent plus ; 8 px d'air au-dessus et en dessous de chaque rangée.
for (const scheme of ['light', 'dark']) {
  test(`Réglages : 8 px d’air autour des contrôles, rangées Données et cases, thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await page.locator('#open-settings').click();
    const box = sel => page.locator(sel).first().boundingBox();
    const rangee = sel => page.locator(sel).first().evaluate(e => { const r = e.closest('.row-data, .opt').getBoundingClientRect(), c = e.getBoundingClientRect(); return { haut: c.top - r.top, bas: r.bottom - c.bottom, h: c.height }; });
    // Contrôle à l'intérieur de sa rangée : au moins 8 px (filet de 1 px compris) au-dessus et en dessous.
    for (const sel of ['#refresh', '#vider', '#opt-gouter']) {
      const r = await rangee(sel);
      expect(r.haut, sel + ' haut').toBeGreaterThanOrEqual(8);
      expect(r.bas, sel + ' bas').toBeGreaterThanOrEqual(8);
    }
    for (const sel of ['#refresh', '#vider']) expect((await box(sel)).height).toBeGreaterThanOrEqual(48);
    // Deux boutons de rangées voisines : au moins 16 px entre eux.
    const [a, l, v] = [await box('#refresh'), await box('#hist'), await box('#vider')];
    expect(l.y - (a.y + a.height)).toBeGreaterThanOrEqual(16);
    expect(v.y - (l.y + l.height)).toBeGreaterThanOrEqual(16);
  });
}
