import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { open } from './helpers.mjs';

// Rouge et jaune du drapeau de l'Occitanie (flagcolorcodes.com/occitania) : couleurs principales de tout le site,
// sauf les petites pastilles d'allergènes et de labels (--f-*, --lbl-*, --hit-*) et le logo AM.31 (--logo-*), qui gardent les leurs.
const ROUGE = '#C1000A', JAUNE = '#FFD800';
const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const hsl = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return { h: (h + 360) % 360, s, l };
};
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('jetons : --acc et --jaune-app valent le rouge et le jaune du drapeau, une seule fois chacun', () => {
  const css = lire('index.html');
  expect(css.match(/--acc:#[0-9A-Fa-f]{6}/g)).toEqual(['--acc:' + ROUGE]);
  expect(css.match(/--jaune-app:#[0-9A-Fa-f]{6}/g)).toEqual(['--jaune-app:' + JAUNE]);
});

test('aucune autre teinte de rouge ou de jaune dans les couleurs de l’appli (hors pastilles et logo)', () => {
  const css = lire('index.html').split('</style>')[0];
  const exemptes = /^--(f-|lbl-|hit-|logo-)/;
  const trouvees = [];
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\b/g)) if (!exemptes.test(m[1])) trouvees.push([m[1], m[2].toUpperCase()]);
  for (const m of css.matchAll(/(?<![\w-]:)(?<![\w-])(#[0-9A-Fa-f]{6})\b(?!;?\s*--)/g)) trouvees.push(['(en dur)', m[1].toUpperCase()]);
  const hors = trouvees.filter(([, hex]) => {
    if (hex === ROUGE || hex === JAUNE) return false;
    const { h, s, l } = hsl(hex);
    const rouge = (h >= 335 || h <= 25) && s >= 0.35 && l >= 0.1 && l <= 0.95;
    const jaune = h >= 38 && h <= 65 && s >= 0.5 && l >= 0.1 && l <= 0.95;
    return rouge || jaune;
  });
  expect(hors).toEqual([]);
});

test('manifeste : thème et écran de démarrage au rouge du drapeau', () => {
  const m = JSON.parse(lire('manifest.json'));
  expect(m.theme_color).toBe(ROUGE);
  expect(m.background_color).toBe(ROUGE);
});

test('icônes : les pixels opaques sont rouge et jaune du drapeau (hors bords adoucis)', async ({ page }) => {
  await open(page);
  for (const f of ['icon-192.png', 'icon-512.png']) {
    const r = await page.evaluate(async src => {
      const bmp = await createImageBitmap(await (await fetch(src)).blob());
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; const n = {};
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) { const k = '#' + [0, 1, 2].map(j => d[i + j].toString(16).padStart(2, '0')).join('').toUpperCase(); n[k] = (n[k] || 0) + 1; }
      const tot = Object.values(n).reduce((a, b) => a + b, 0);
      return { rouge: (n['#C1000A'] || 0) / tot, jaune: (n['#FFD800'] || 0) / tot };
    }, '/' + f);
    expect(r.rouge + r.jaune).toBeGreaterThan(0.97);
  }
});

for (const scheme of ['light', 'dark']) {
  test(`alertes allergie : fond rouge du drapeau, texte blanc ≥ 4,5:1, thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript(() => localStorage.setItem('surveilles', '["gluten"]'));
    await open(page);
    await expect(page.locator('.watch-alert')).toBeVisible();
    const st = sel => page.locator(sel).first().evaluate(e => { const s = getComputedStyle(e); return { bg: s.backgroundColor, c: s.color }; });
    for (const sel of ['.watch-alert', '.ck:has(:checked)']) {
      // L'appli redessine la liste quand la composition arrive : on réessaie plutôt que de lire un élément déjà remplacé.
      await expect.poll(async () => (await st(sel)).bg).toBe('rgb(193, 0, 10)');
      const s = await st(sel);
      expect(ratio(s.c, s.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

// Plan Y du 05/12/2026 : le rouge n'est jamais un texte (≈ 2,6:1 sur fond sombre) ; il reste en traits et contours, identique en clair et en sombre.
for (const scheme of ['light', 'dark']) {
  test(`texte neutre, traits rouges, choix jaune : même rendu en ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toBeVisible();
    const st = (sel, props) => page.locator(sel).first().evaluate((e, p) => { const s = getComputedStyle(e); return Object.fromEntries(p.map(k => [k, s[k]])); }, props);
    const txt = (await st('body', ['color'])).color;
    // Public et J/S non choisis : contour et texte neutres.
    for (const sel of ['.pub label:not(:has(:checked))', '#vue-btn span[data-v=semaine]']) {
      const c = await st(sel, ['color', 'borderTopColor']);
      expect(c.color).toBe(txt);
      expect(c.borderTopColor).toBe(txt);
    }
    // Titre de section : texte neutre + trait rouge à gauche.
    const t = await st('.svc-title', ['color', 'borderLeftColor', 'borderLeftWidth']);
    expect(t.color).toBe(txt);
    expect(t.borderLeftColor).toBe('rgb(193, 0, 10)');
    expect(t.borderLeftWidth).toBe('4px');
    // Fiche du jour : contour rouge.
    expect((await st('.day.today', ['outlineColor'])).outlineColor).toBe('rgb(193, 0, 10)');
    // Réglages : titres neutres à trait rouge, choix d'Apparence en jaune texte foncé.
    await page.locator('#open-settings').click();
    const h = await st('.sheet h4', ['color', 'borderLeftColor']);
    expect(h.color).toBe(txt);
    expect(h.borderLeftColor).toBe('rgb(193, 0, 10)');
    const a = await st('.sheet .seg:not(.pub) .opt:has(:checked)', ['backgroundColor', 'color']);
    expect(a.backgroundColor).toBe('rgb(255, 216, 0)');
    expect(ratio(a.color, a.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  });
}

test('thème sombre : l’anneau de focus reste jaune (lisible), thème clair : rouge', async ({ page }) => {
  for (const [scheme, att] of [['dark', 'rgb(255, 216, 0)'], ['light', 'rgb(193, 0, 10)']]) {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--anneau').trim())).toBe(att === 'rgb(255, 216, 0)' ? '#FFD800' : '#C1000A');
  }
});

// Réglages › Données : « Actualiser » et « Vider l'historique » sont de vrais boutons à contour neutre (pas un texte à trait rouge).
for (const scheme of ['light', 'dark']) {
  test(`boutons de Réglages › Données : contour neutre, 48 px, sans trait rouge, thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await page.locator('#open-settings').click();
    const txt = await page.locator('body').evaluate(e => getComputedStyle(e).color);
    for (const id of ['#refresh', '#vider']) {
      const c = await page.locator(id).evaluate(e => { const s = getComputedStyle(e); return { h: e.getBoundingClientRect().height, b: s.borderTopColor, bw: s.borderTopWidth, l: s.borderLeftColor, c: s.color }; });
      expect(c.c).toBe(txt);
      expect(c.b).toBe(txt);
      expect(c.l).toBe(txt);   // plus de trait rouge à gauche
      expect(c.bw).toBe('1px');
      expect(c.h).toBeGreaterThanOrEqual(48);
    }
  });
}
