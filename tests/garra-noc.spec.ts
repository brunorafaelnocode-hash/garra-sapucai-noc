import { test, expect } from '@playwright/test';

const BASE = '/';

test.beforeEach(async ({ page }) => {
  await page.goto(BASE);
  // silencia erros de console que não são críticos (ex.: CDN do Supabase indisponível no teste)
  page.on('pageerror', (err) => {
    // falhas de rede do CDN não devem derrubar a bateria, mas erros de JS sí
    if (!/supabase|fonts|cdn/i.test(err.message)) console.log('PAGEERROR:', err.message);
  });
});

test('01 - Dashboard BLACK CLEAN renderiza KPIs e alertas', async ({ page }) => {
  await expect(page.locator('#lusion-hero-title')).toBeVisible();
  await expect(page.locator('#lusion-hero-title')).toHaveText(/PRECISÃO EM CADA PONTO\./);
  await expect(page.locator('#kpiGrid .garra-kpi')).toHaveCount(8);
  await expect(page.locator('#statusBars .garra-bar-row')).toHaveCount(5);
  await expect(page.locator('#categoryBars .garra-bar-row')).toHaveCount(3);
  await expect(page.locator('#alertsList')).toBeVisible();
});

test('02 - Carrega demo e renderiza pontos CFTV', async ({ page }) => {
  page.on('dialog', (d) => void d.accept());
  await page.click('.nav-btn[data-view="dados"]');
  await page.click('#btnLoadDemo');
  await expect(page.locator('#pontosCount')).toHaveText(/de \d+ ponto/);
  await expect(page.locator('#pontosList .card')).not.toHaveCount(0);
});

test('03 - Navegação entre todas as views', async ({ page }) => {
  const views = ['dashboard', 'pontos', 'pipeline', 'staging', 'calculadora', 'desmobilizacao', 'dados'];
  for (const v of views) {
    await page.click(`.nav-btn[data-view="${v}"]`);
    await expect(page.locator(`#view-${v}`)).toBeVisible();
  }
});

test('04 - Modal de cadastro de ponto com validação', async ({ page }) => {
  await page.click('.nav-btn[data-view="pontos"]');
  await page.click('#btnNovoPonto');
  await expect(page.locator('#modal')).toBeVisible();
  await expect(page.locator('#modalTitle')).toHaveText('Novo ponto');
  // envio vazio deve bloquear
  await page.click('#pointForm button[type="submit"]');
  await expect(page.locator('#formErrors')).toBeVisible();
  await expect(page.locator('#formErrors')).toContainText('obrigatório');
  // preenche e salva
  await page.fill('#fPointId', 'CAM-TEST-999');
  await page.fill('#fNome', 'Teste Automatizado');
  await page.fill('#fPointSetor', 'Setor 99 - Teste');
  await page.fill('#fSerial', 'SN-TEST-999');
  await page.click('#pointForm button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('Ponto cadastrado');
  await expect(page.locator('#pontosList .card')).toContainText('CAM-TEST-999');
});

test('05 - Fluxo de staging: checklist bloqueia liberação', async ({ page }) => {
  await page.click('.nav-btn[data-view="staging"]');
  await expect(page.locator('#stagingSummary')).toBeVisible();
  const pendingBefore = await page.locator('#stagingList .card').count();
  const chk = page.locator('#stagingList input.chk').first();
  if (await chk.count()) {
    await chk.check();
    await expect(page.locator('#stagingList')).toBeVisible();
  }
  expect(await page.locator('#stagingList .card').count()).toBe(pendingBefore);
});

test('06 - Calculadora de banda com valores esperados', async ({ page }) => {
  await page.click('.nav-btn[data-view="calculadora"]');
  await page.fill('#calcCam', '300');
  await page.selectOption('#calcCodec', 'H.265');
  await page.selectOption('#calcRes', '1080p');
  await expect(page.locator('#calcBandaOut')).toContainText('600');
});

test('07 - Calculadora PoE', async ({ page }) => {
  await page.click('.nav-btn[data-view="calculadora"]');
  await page.fill('#calcPoeCam', '20');
  await page.fill('#calcPoeW', '15');
  await page.fill('#calcPoeCap', '250');
  await expect(page.locator('#calcPoeOut')).toContainText('300');
});

test('08 - Desmobilização: filtro e recolhimento', async ({ page }) => {
  await page.click('.nav-btn[data-view="desmobilizacao"]');
  await page.fill('#demoFilter', 'recolhidas');
  await expect(page.locator('#demoList')).toBeVisible();
  await page.fill('#demoFilter', 'pendentes');
  await expect(page.locator('#demoList')).toBeVisible();
});

test('09 - Dados / Backup: export buttons e reset', async ({ page }) => {
  await page.click('.nav-btn[data-view="dados"]');
  await expect(page.locator('#btnLoadDemo')).toBeVisible();
  await expect(page.locator('#btnExportCsv')).toBeVisible();
  await expect(page.locator('#btnExportJson')).toBeVisible();
  await page.on('dialog', (d) => void d.accept());
  await page.click('#btnReset');
  await expect(page.locator('#dataStats')).toBeVisible();
});

test('10 - Ops workspace: formulário + fila + sync', async ({ page }) => {
  await page.click('#btn-jump-ops');
  await expect(page.locator('#garra-ops-controls')).toBeVisible();
  await expect(page.locator('#garra-ops-controls [data-tab="os"]')).toHaveCount(1);
  await page.fill('#garra-filter-input', 'OS-001');
  await expect(page.locator('#garra-ops-controls')).toContainText('Fila');
  // cria OS via quick form
  await page.fill('#garra-quick-form input[name="titulo"]', 'OS-001 Teste');
  await page.fill('#garra-quick-form input[name="extra"]', 'Av. Paulista 1000');
  await page.click('#garra-quick-form button[type="submit"]');
  await expect(page.locator('#garra-ops-controls')).toContainText('work_orders');
  // sync (sem credenciais -> mantém fila local)
  await page.click('[data-action="sync"]');
  await expect(page.locator('#garra-ops-controls')).toContainText('Fila Pendente');
});

test('11 - Lanterna 3 niveis e inversão de tema', async ({ page }) => {
  const lamp = page.locator('#btn-lamp-mode');
  await expect(lamp).toHaveText(/Lanterna: Raio de Sol/);
  await lamp.click();
  await expect(lamp).toHaveText(/Lanterna: Invertida/);
  await lamp.click();
  await expect(lamp).toHaveText(/Lanterna: Desligada/);
  const themeBtn = page.locator('#btn-theme-toggle');
  await expect(themeBtn).toHaveText(/Tema: Black Clean/);
  await themeBtn.click();
  await expect(themeBtn).toHaveText(/Tema: Claro Invertido/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await themeBtn.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('12 - Cadastro / login Google handlers', async ({ page }) => {
  await page.fill('#garra-auth-email', 'operador@brasilguard.local');
  await page.click('#garra-btn-cadastro');
  await expect(page.locator('#garra-auth-status')).toHaveText(/Operador: operador@brasilguard.local/);
  await page.click('#garra-btn-google');
  await expect(page.locator('#garra-auth-status')).toHaveText(/Google: operador@brasilguard.local/);
});
