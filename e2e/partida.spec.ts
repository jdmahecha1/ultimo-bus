import { expect, test, type Page } from '@playwright/test';

/** Juega la noche entera eligiendo con `elegir` y avanzando el texto con clics. */
async function jugar(page: Page, elegir: (n: number, paso: number) => number, fotos: Record<string, string> = {}) {
  const tomadas = new Set<string>();
  for (let paso = 0; paso < 1500; paso++) {
    if (await page.locator('#final').isVisible()) return;
    if (fotos['telon'] && !tomadas.has('telon') && (await page.locator('#telon-caja.visible').count())) {
      tomadas.add('telon');
      await page.screenshot({ path: `test-results/${fotos['telon']}` });
    }
    const texto = (await page.locator('#texto').textContent()) ?? '';
    for (const [clave, archivo] of Object.entries(fotos)) {
      if (!tomadas.has(clave) && texto.includes(clave)) {
        tomadas.add(clave);
        await page.waitForTimeout(400);
        await page.screenshot({ path: `test-results/${archivo}` });
      }
    }
    const ops = page.locator('#opciones button');
    const n = await ops.count();
    if (n > 0) await ops.nth(elegir(n, paso) % n).click();
    else if (await page.locator('#dialogo').isVisible()) await page.locator('#texto').click({ force: true });
    await page.waitForTimeout(60);
  }
  throw new Error('La partida no terminó');
}

test('el menú carga sin errores', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Último Bus' })).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/menu-${test.info().project.name}.png` });
  expect(errores).toEqual([]);
});

test('una noche ayudando a todos llega a un final y se guarda en la galería', async ({ page }) => {
  test.setTimeout(240_000);
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto('/?veloz');
  await page.getByRole('button', { name: 'Empezar la vuelta' }).click();
  const p = test.info().project.name;
  await jugar(page, () => 0, {
    'Hoy no vendí': `mercado-${p}.png`,
    'catorce horas de turno': `hospital-${p}.png`,
    'Puente de los Tres Ríos': `puente-${p}.png`,
    'Terminal Norte. Las': `llegada-${p}.png`,
    'Y llegó a tiempo': `fiesta-${p}.png`,
    'Bueno, mija': `despedida-${p}.png`,
    telon: `telon-${p}.png`,
  });
  await expect(page.locator('#final-titulo')).not.toBeEmpty();
  await expect(page.locator('#epilogo li')).toHaveCount(7);
  await page.screenshot({ path: `test-results/final-${p}.png` });
  await page.getByRole('button', { name: /Finales vistos: 1 de 4/ }).click();
  await expect(page.locator('#lista-finales li:not(.bloqueado)')).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('la partida se guarda y se puede seguir después de recargar', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?veloz');
  await page.getByRole('button', { name: 'Empezar la vuelta' }).click();
  // Avanzar hasta pasar tres decisiones.
  let decisiones = 0;
  for (let paso = 0; paso < 400 && decisiones < 3; paso++) {
    const ops = page.locator('#opciones button');
    if ((await ops.count()) > 0) {
      await ops.last().click();
      decisiones++;
    } else await page.locator('#texto').click({ force: true });
    await page.waitForTimeout(60);
  }
  await page.reload();
  await page.getByRole('button', { name: 'Seguir la vuelta' }).click();
  await expect(page.locator('#dialogo')).toBeVisible();
  await expect(page.locator('#hora')).not.toHaveText('11:10 p. m.');
});
