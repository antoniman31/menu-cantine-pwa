// Fausse API Opendatasoft : les tests ne dépendent pas du réseau de la mairie.
import { readFileSync } from 'node:fs';

export const DATA = JSON.parse(readFileSync(new URL('./fixtures/data.json', import.meta.url)));
// Jeudi 3 décembre 2026, 10 h à Paris : « aujourd'hui » des tests.
export const NOW = new Date('2026-12-03T10:00:00+01:00');

const inValues = where => [...where.matchAll(/'((?:[^']|'')*)'/g)].map(m => m[1].replace(/''/g, "'"));

export async function fakeApi(page, { fail = false } = {}) {
  await page.route('**/data.toulouse-metropole.fr/**', route => {
    if (fail) return route.abort();
    const url = new URL(route.request().url());
    const where = url.searchParams.get('where') || '';
    let body;
    if (url.pathname.includes('/menus/')) {
      const [from, to] = [...where.matchAll(/date'([\d-]+)'/g)].map(m => m[1]);
      const pop = (where.match(/libelle_population_cible="([^"]+)"/) || [])[1];
      const results = DATA.menus.filter(r => r.datemenu.slice(0, 10) >= from && r.datemenu.slice(0, 10) < to && r.libelle_population_cible === pop);
      // /records renvoie une enveloppe, /exports/json un tableau nu.
      body = url.pathname.includes('/exports/') ? results : { total_count: results.length, results };
    } else if (url.pathname.includes('plats-extrait-de-datameal')) {
      const v = inValues(where); body = DATA.plats.filter(p => v.includes(p.code_plat));
    } else if (url.pathname.includes('denrees-extrait-de-datameal')) {
      const v = inValues(where); body = DATA.denrees.filter(d => v.includes(d.code_recette));
    } else return route.fulfill({ status: 404, body: '{}' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

export async function open(page, opts = {}) {
  await page.clock.setFixedTime(opts.now ? new Date(opts.now) : NOW);
  await fakeApi(page, opts);
  await page.goto('./');
}

// Choisit un jour dans la bande (lun. … ven.) par son nom accessible, ex. /vendredi 4/.
export function pickDay(page, name) {
  return page.getByRole('tab', { name }).click();
}

// Glissement au doigt simulé par des événements pointeur de type « touch ».
export function swipe(page, dx, dy = 0) {
  return page.evaluate(([dx, dy]) => {
    const el = document.querySelector('main'), x = 200, y = 400;
    const ev = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy }));
    ev('pointerdown', x, y); ev('pointerup', x + dx, y + dy);
  }, [dx, dy]);
}

// Contraste WCAG de chaque texte visible, fond reconstitué en composant les fonds des ancêtres.
export function contrastFailures(page, min = 4.5) {
  return page.evaluate(min => {
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
    const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (x, y) => { const [h, l] = [lum(x), lum(y)].sort((a, b) => b - a); return (h + 0.05) / (l + 0.05); };
    const bgOf = el => {
      const chain = []; for (let e = el; e; e = e.parentElement) chain.push(parse(getComputedStyle(e).backgroundColor));
      return chain.reverse().reduce((acc, c) => over(c, acc), { r: 255, g: 255, b: 255, a: 1 });
    };
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own || !el.checkVisibility() || el.closest('.sr-only')) continue;
      // Un contrôle désactivé est exempté du contraste (WCAG 1.4.3, composants inactifs) ; le test des jours grisés
      // (vues.spec.mjs) impose quand même 3:1 pour qu'ils restent lisibles.
      if (el.closest(':disabled')) continue;
      // Seule dérogation : « Toulouse » en jaune occitan (3,4:1), décision d'Antoni ; voir entete.spec.mjs.
      if (el.closest('[data-derogation=contraste]')) continue;
      const cs = getComputedStyle(el), fg = over(parse(cs.color), bgOf(el));
      const r = ratio(fg, bgOf(el));
      // Un glyphe seul dans un bouton étiqueté est une icône : seuil WCAG 1.4.11 de 3:1.
      const icon = el.matches('button[aria-label]') && !/\p{L}/u.test(el.textContent);
      if (r < (icon ? 3 : min)) out.push(`${el.textContent.trim().slice(0, 30)} : ${r.toFixed(2)}`);
    }
    return out;
  }, min);
}
