import { test, expect, Page } from '@playwright/test';

const BASE = '/';
const SUPABASE_URL = 'https://garra-tests.supabase.co';
const SUPABASE_ANON_KEY = 'test-public-anon-key';

const AUTH_MOCK = `
  window.__garraAuthCalls = [];
  window.GARRA_SUPABASE_URL = ${JSON.stringify(SUPABASE_URL)};
  window.GARRA_SUPABASE_ANON_KEY = ${JSON.stringify(SUPABASE_ANON_KEY)};
  window.supabase = {
    createClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: null } }),
        onAuthStateChange: (_event, session) => ({ data: { subscription: { unsubscribe() {} } }, session }),
        signInWithPassword: async (payload) => {
          window.__garraAuthCalls.push(['signInWithPassword', payload]);
          return { data: { session: { user: { email: payload.email } } }, error: null };
        },
        signUp: async (payload) => {
          window.__garraAuthCalls.push(['signUp', payload]);
          return { data: { session: { user: { email: payload.email } } }, error: null };
        },
        signInWithOAuth: async (payload) => {
          window.__garraAuthCalls.push(['signInWithOAuth', payload]);
          return { data: {}, error: null };
        },
        signOut: async () => ({ error: null })
      }
    })
  };
`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  await page.goto(BASE);
  page.on('pageerror', (error) => {
    if (!/supabase|fonts|cdn/i.test(error.message)) throw error;
  });
});

async function navigate(page: Page, view: string) {
  await page.evaluate((selectedView) => {
    document.querySelector(`.nav-btn[data-view="${selectedView}"]`)?.click();
  }, view);
}

async function openConta(page: Page, withMock = true) {
  if (withMock) {
    await page.route('https://cdn.jsdelivr.net/**', (route) =>
      route.fulfill({ body: '', contentType: 'application/javascript' })
    );
    await page.addInitScript(AUTH_MOCK);
  }
  await page.goto(BASE);
  await page.click('.garra-header-account');
  await expect(page.locator('#view-conta')).toBeVisible();
}

test('01 - Dashboard renderiza KPIs, barras e alertas', async ({ page }) => {
  await expect(page.locator('#lusion-hero-title')).toHaveText(/PRECISÃO EM CADA PONTO\./);
  await expect(page.locator('#kpiGrid .kpi')).toHaveCount(8);
  await expect(page.locator('#statusBars > div')).toHaveCount(5);
  await expect(page.locator('#categoryBars > div')).toHaveCount(3);
  await expect(page.locator('#alertsList li').first()).toBeVisible();
});

test('02 - Demo carrega e renderiza pontos CFTV', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await page.click('.nav-btn[data-view="dados"]');
  await page.click('#btnLoadDemo');
  await expect(page.locator('#pontosCount')).toHaveText(/de \d+ ponto/);
  await expect(page.locator('#pontosList .card')).not.toHaveCount(0);
});

test('03 - Rotas DOM navegam todas as views', async ({ page }) => {
  const views = ['dashboard', 'pontos', 'pipeline', 'staging', 'calculadora', 'desmobilizacao', 'dados', 'conta'];
  for (const view of views) {
    await navigate(page, view);
    await expect(page.locator(`#view-${view}`)).toBeVisible();
    await expect(page.locator('.nav-btn[data-view="' + view + '"]').first()).toHaveClass(/nav-active/);
  }
  await page.click('.garra-header-account');
  await expect(page.locator('#view-conta')).toBeVisible();
});

test('04 - Cadastro de ponto valida obrigatórios e salva', async ({ page }) => {
  await page.click('.nav-btn[data-view="pontos"]');
  await page.click('#btnNovoPonto');
  await expect(page.locator('#modal')).toBeVisible();
  await page.click('#pointForm button[type="submit"]');
  await expect(page.locator('#formErrors')).toBeVisible();
  await expect(page.locator('#formErrors')).toContainText('obrigatório');
  await page.fill('#fPointId', 'CAM-TEST-999');
  await page.fill('#fNome', 'Teste Automatizado');
  await page.fill('#fPointSetor', 'Setor 99 - Teste');
  await page.fill('#fSerial', 'SN-TEST-999');
  await page.click('#pointForm button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('Ponto cadastrado');
  await expect(page.locator('#pontosList')).toContainText('CAM-TEST-999');
});

test('05 - Staging mantém checklist e bloqueia liberação', async ({ page }) => {
  await page.click('.nav-btn[data-view="staging"]');
  await expect(page.locator('#stagingSummary')).toBeVisible();
  const checkbox = page.locator('#stagingList input.chk').first();
  if (await checkbox.count()) {
    const before = await page.locator('#stagingList .card').count();
    await checkbox.check();
    const after = await page.locator('#stagingList .card').count();
    expect(after).toBe(before);
    await expect(checkbox).toBeChecked();
  }
});

test('06 - Calculadora de banda calcula 600 Mbps', async ({ page }) => {
  await page.click('.nav-btn[data-view="calculadora"]');
  await page.fill('#calcCam', '300');
  await page.selectOption('#calcCodec', 'H.265');
  await page.selectOption('#calcRes', '1080p');
  await page.dispatchEvent('#calcCam', 'input');
  await expect(page.locator('#calcBandaOut')).toContainText('600');
});

test('07 - Calculadora PoE calcula 300 W', async ({ page }) => {
  await page.click('.nav-btn[data-view="calculadora"]');
  await page.fill('#calcPoeCam', '20');
  await page.fill('#calcPoeW', '15');
  await page.fill('#calcPoeCap', '250');
  await page.dispatchEvent('#calcPoeCam', 'input');
  await expect(page.locator('#calcPoeOut')).toContainText('300');
});

test('08 - Desmobilização responde aos filtros', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await page.click('.nav-btn[data-view="dados"]');
  await page.click('#btnLoadDemo');
  await navigate(page, 'desmobilizacao');
  for (const filter of ['pendentes', 'recolhidas', '']) {
    await page.fill('#demoFilter', filter);
    await page.dispatchEvent('#demoFilter', 'change');
    await expect(page.locator('#demoList')).toBeVisible();
    await expect(page.locator('#demoList .card').first()).toBeVisible();
  }
});

test('09 - Dados expõem ações de backup e reset', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await page.click('.nav-btn[data-view="dados"]');
  await expect(page.locator('#btnLoadDemo')).toBeVisible();
  await expect(page.locator('#btnExportCsv')).toBeVisible();
  await expect(page.locator('#btnExportJson')).toBeVisible();
  await page.click('#btnReset');
  await expect(page.locator('#dataStats')).toContainText('Pontos cadastrados: 0');
});

test('10 - Workspace operacional cria OS e mantém fila', async ({ page }) => {
  await page.click('#btn-jump-ops');
  await expect(page.locator('#garra-ops-controls [data-tab="os"]')).toHaveCount(1);
  await page.fill('#garra-quick-form input[name="titulo"]', 'OS-001 Teste');
  await page.fill('#garra-quick-form input[name="extra"]', 'Av. Paulista 1000');
  await page.click('#garra-quick-form button[type="submit"]');
  await expect(page.locator('#garra-ops-controls')).toContainText('work_orders');
  await page.click('[data-action="sync"]');
  await expect(page.locator('#garra-ops-controls')).toContainText('Fila Pendente');
});

test('11 - Eventos de lanterna e tema funcionam', async ({ page }) => {
  const lamp = page.locator('#btn-lamp-mode');
  await expect(lamp).toHaveText(/Lanterna: Raio de Sol/);
  await lamp.click();
  await expect(lamp).toHaveText(/Lanterna: Invertida/);
  await lamp.click();
  await expect(lamp).toHaveText(/Lanterna: Desligada/);
  const theme = page.locator('#btn-theme-toggle');
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('12 - DOM não contém IDs duplicados', async ({ page }) => {
  const duplicates = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]'), (el) => el.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(duplicates).toEqual([]);
});

test('13 - Logo oficial está no cabeçalho e na abertura', async ({ page }) => {
  await expect(page.locator('.garra-brand img[src="./brand/garra-online-logo.png"]')).toBeVisible();
  await expect(page.locator('.garra-opening-logo')).toBeVisible();
  const naturalWidth = await page.locator('.garra-opening-logo').evaluate((img) => img.naturalWidth);
  expect(naturalWidth).toBeGreaterThan(0);
});

test('14 - SEO possui título, descrição, canonical e FAQ', async ({ page }) => {
  await expect(page).toHaveTitle(/GARRA ON LINE.*Monitoramento CFTV e NOC Sapucaí/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /monitoramento CFTV/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://garra-sapucai-noc.vercel.app/');
  await expect(page.locator('.garra-faq details')).toHaveCount(4);
  const faqJson = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(faqJson || '{}').mainEntity).toHaveLength(4);
});

test('15 - Botão fixo de WhatsApp é claro e mantém contato', async ({ page }) => {
  const button = page.locator('#garra-whatsapp');
  await expect(button).toBeVisible();
  await expect(button).toHaveText('Falar no WhatsApp');
  await expect(button).toHaveAttribute('href', /^https:\/\/wa\.me\//);
  await expect(button).toHaveAttribute('target', '_blank');
});

test('16 - Assets essenciais respondem 200', async ({ page }) => {
  const assets = [
    '/robots.txt',
    '/404.html',
    '/styles.css',
    '/app.js',
    '/auth.js',
    '/ops-workspace.js',
    '/sync-ops-module.js',
    '/brand/garra-online-logo.png'
  ];
  const responses = await Promise.all(assets.map((path) => page.request.get(path)));
  expect(responses.map((response) => response.status())).toEqual(Array(assets.length).fill(200));
});

test('17 - Página 404 personalizada contém retorno e suporte', async ({ page }) => {
  const response = await page.request.get('/404.html');
  const html = await response.text();
  expect(response.status()).toBe(200);
  expect(html).toContain('Voltar ao painel GARRA NOC');
  expect(html).toContain('Falar no WhatsApp');
  expect(html).toContain('brand/garra-online-logo.png');
});

test('18 - Conta avisa quando Supabase não está configurado', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', (route) =>
    route.fulfill({ body: '', contentType: 'application/javascript' })
  );
  await page.goto(BASE);
  await page.click('.garra-header-account');
  await expect(page.locator('#view-conta')).toBeVisible();
  await expect(page.locator('#garra-auth-status')).toContainText('Supabase Auth não configurado');
});

test('19 - Conta chama signUp do Supabase Auth', async ({ page }) => {
  await openConta(page);
  await page.fill('#garra-auth-email', 'operador@garraonline.com.br');
  await page.fill('#garra-auth-password', 'garra123');
  await page.click('#garra-btn-cadastro');
  await expect(page.locator('#garra-auth-status')).toContainText(/Conta criada|Operador autenticado/);
  const calls = await page.evaluate(() => window.__garraAuthCalls);
  expect(calls).toHaveLength(1);
  expect(calls[0][0]).toBe('signUp');
  expect(calls[0][1]).toEqual({ email: 'operador@garraonline.com.br', password: 'garra123' });
});

test('20 - Conta chama signInWithPassword do Supabase Auth', async ({ page }) => {
  await openConta(page);
  await page.fill('#garra-auth-email', 'operador@garraonline.com.br');
  await page.fill('#garra-auth-password', 'garra123');
  await page.click('#garra-btn-login');
  await expect(page.locator('#garra-auth-status')).toContainText('Operador autenticado');
  const calls = await page.evaluate(() => window.__garraAuthCalls);
  expect(calls[0][0]).toBe('signInWithPassword');
  expect(calls[0][1].email).toBe('operador@garraonline.com.br');
});

test('21 - Conta chama signInWithOAuth do Google', async ({ page }) => {
  await openConta(page);
  await page.fill('#garra-auth-email', 'operador@garraonline.com.br');
  await page.click('#garra-btn-google');
  await expect(page.locator('#garra-auth-status')).toContainText('Abrindo login seguro do Google');
  const calls = await page.evaluate(() => window.__garraAuthCalls);
  expect(calls[0][0]).toBe('signInWithOAuth');
  expect(calls[0][1]).toEqual({ provider: 'google' });
});

test('22 - Conta bloqueia formulário inválido sem chamar Supabase', async ({ page }) => {
  await openConta(page);
  await page.click('#garra-btn-login');
  await expect(page.locator('#garra-auth-status')).not.toContainText('Autenticando');
  const calls = await page.evaluate(() => window.__garraAuthCalls);
  expect(calls).toHaveLength(0);
});

test('23 - Logo transparente não tem fundo branco', async ({ page }) => {
  const response = await page.request.get('/brand/garra-online-logo.png');
  expect(response.status()).toBe(200);
  const info = await page.evaluate(async () => {
    const response = await fetch('./brand/garra-online-logo.png');
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const transparent = [];
    for (let i = 0; i < data.length; i += 4) transparent.push(data[i + 3]);
    const at = (x, y) => transparent[y * bitmap.width + x];
    return {
      width: bitmap.width,
      height: bitmap.height,
      corners: [at(0, 0), at(bitmap.width - 1, 0), at(0, bitmap.height - 1), at(bitmap.width - 1, bitmap.height - 1)],
      transparentRatio: transparent.filter((alpha) => alpha === 0).length / transparent.length,
      maxCornerBox: Math.max(at(0, 0), at(bitmap.width - 1, 0), at(0, bitmap.height - 1), at(bitmap.width - 1, bitmap.height - 1))
    };
  });
  expect(info.corners).toEqual([0, 0, 0, 0]);
  expect(info.transparentRatio).toBeGreaterThan(0.5);
  expect(info.maxCornerBox).toBe(0);
});

test('24 - Interface não exibe BLACK CLEAN', async ({ page }) => {
  const text = await page.locator('body').innerText();
  expect(text).not.toContain('BLACK CLEAN');
  expect(text).not.toContain('Black Clean');
  await expect(page.locator('#btn-theme-toggle')).toHaveText('Tema: Escuro');
  await page.click('#btn-theme-toggle');
  await expect(page.locator('#btn-theme-toggle')).toHaveText('Tema: Claro');
  const textAfterTheme = await page.locator('body').innerText();
  expect(textAfterTheme).not.toContain('BLACK CLEAN');
  expect(textAfterTheme).not.toContain('Black Clean');
});

test('25 - Elementos aprovados permanecem e WhatsApp não sobrepõe rodapé', async ({ page }) => {
  await expect(page.locator('#lusion-hero-title')).toHaveText('PRECISÃO EM CADA PONTO.');
  await expect(page.locator('.garra-faq details')).toHaveCount(4);
  const button = page.locator('#garra-whatsapp');
  const footer = page.locator('.garra-footer');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const buttonBox = await button.boundingBox();
  const footerBox = await footer.boundingBox();
  expect(buttonBox).not.toBeNull();
  expect(footerBox).not.toBeNull();
  const overlaps = !(
    buttonBox.x + buttonBox.width <= footerBox.x ||
    footerBox.x + footerBox.width <= buttonBox.x ||
    buttonBox.y + buttonBox.height <= footerBox.y ||
    footerBox.y + footerBox.height <= buttonBox.y
  );
  expect(overlaps).toBe(false);
});

test('26 - Administrar abre painel em tela inteira', async ({ page }) => {
  await page.click('#btn-open-admin');
  await expect(page.locator('#garra-admin-screen')).toHaveClass(/admin-open/);
  const root = page.locator('.garra-admin');
  const styles = await root.evaluate((el) => {
    const css = getComputedStyle(el);
    return { display: css.display, width: css.width, minHeight: css.minHeight, flexDirection: css.flexDirection };
  });
  expect(styles.display).toBe('flex');
  expect(styles.width).toBe('1280px');
  expect(parseInt(styles.minHeight, 10)).toBeGreaterThanOrEqual(720);
  expect(styles.flexDirection).toBe('row');
  await expect(page.locator('.garra-admin-sidebar')).toBeVisible();
  await expect(page.locator('.garra-admin-sidebar')).toContainText('GARRA ON LINE');
  await expect(page.locator('.garra-admin-sidebar')).toContainText('Operador GARRA');
  await expect(page.locator('.garra-admin-sidebar')).toContainText('BRafaelS');
  await expect(page.locator('#garra-whatsapp')).toBeHidden();
  await expect(page.locator('#garra-admin-whatsapp')).toBeVisible();
  const home = page.locator('.garra-shell');
  await expect(home).toBeHidden();
});

test('27 - Menu admin tem todos os módulos', async ({ page }) => {
  await page.click('#btn-open-admin');
  const items = await page.locator('.garra-admin-nav button').allInnerTexts();
  expect(items.some((text) => text.includes('Dashboard / KPIs'))).toBe(true);
  expect(items.some((text) => text.includes('Pontos CFTV'))).toBe(true);
  expect(items.some((text) => text.includes('Ordens de Serviço'))).toBe(true);
  expect(items.some((text) => text.includes('Frota'))).toBe(true);
  expect(items.some((text) => text.includes('Comercial'))).toBe(true);
  expect(items.some((text) => text.includes('Financeiro'))).toBe(true);
  expect(items.some((text) => text.includes('Sincronia & Telemetria'))).toBe(true);
  expect(items.some((text) => text.includes('Conta & Permissões'))).toBe(true);
  expect(items.some((text) => text.includes('Voltar ao Início / Sair'))).toBe(true);
  await expect(page.locator('.garra-admin-nav button')).toHaveCount(9);
});

test('28 - Navegação exclusiva entre abas admin', async ({ page }) => {
  const keys = ['visao', 'pontos', 'os', 'frota', 'comercial', 'financeiro', 'telemetria', 'usuarios'];
  await page.click('#btn-open-admin');
  for (const key of keys) {
    await page.click(`.admin-nav-btn[data-admin="${key}"]`);
    await expect(page.locator(`#admin-${key}`)).toBeVisible();
    await expect(page.locator(`#admin-${key}`)).toHaveClass(/admin-active/);
    for (const other of keys.filter((item) => item !== key)) {
      await expect(page.locator(`#admin-${other}`)).toBeHidden();
    }
    if (key === 'pontos') await expect(page.locator('#admin-pontos-mount #view-pontos')).toBeVisible();
    if (key === 'os') await expect(page.locator('#admin-os-mount #garra-ops-controls [data-tab="os"]')).toBeVisible();
    if (key === 'frota') await expect(page.locator('#admin-frota-mount #garra-ops-controls [data-tab="frota"]')).toBeVisible();
    if (key === 'comercial') await expect(page.locator('#admin-comercial-mount #garra-ops-controls [data-tab="comercial"]')).toBeVisible();
    if (key === 'financeiro') await expect(page.locator('#admin-financeiro-mount #garra-ops-controls [data-tab="financeiro"]')).toBeVisible();
    if (key === 'telemetria') await expect(page.locator('#admin-telemetria-mount #garra-ops-controls [data-tab="fila"]')).toBeVisible();
    if (key === 'usuarios') await expect(page.locator('#admin-usuarios-list .admin-table')).toBeVisible();
  }
});

test('29 - Admin mantém integridade dos módulos e volta ao início', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await page.click('#btn-open-admin');
  await page.click('.admin-nav-btn[data-admin="pontos"]');
  await page.click('#btnNovoPonto');
  await expect(page.locator('#modal')).toBeVisible();
  await page.fill('#fPointId', 'CAM-ADMIN-001');
  await page.fill('#fNome', 'Painel Administrativo');
  await page.fill('#fPointSetor', 'Setor Admin');
  await page.fill('#fSerial', 'SN-ADMIN-001');
  await page.click('#pointForm button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('Ponto cadastrado');
  await page.click('.admin-nav-btn[data-admin="os"]');
  await page.fill('#garra-quick-form input[name="titulo"]', 'OS-ADMIN-001');
  await page.fill('#garra-quick-form input[name="extra"]', 'Nova Iguacu');
  await page.click('#garra-quick-form button[type="submit"]');
  await expect(page.locator('#admin-os-mount')).toContainText('work_orders');
  await page.click('#admin-back-home');
  await expect(page.locator('#garra-admin-screen')).not.toHaveClass(/admin-open/);
  await expect(page.locator('.garra-shell')).toBeVisible();
  await expect(page.locator('#garra-whatsapp')).toBeVisible();
});

test('31 - Admin reflete login Supabase no perfil', async ({ page }) => {
  await openConta(page);
  await page.fill('#garra-auth-email', 'admin@garraonline.com.br');
  await page.fill('#garra-auth-password', 'garra123');
  await page.click('#garra-btn-login');
  await expect(page.locator('#garra-auth-status')).toContainText('Operador autenticado');
  await page.click('#btn-open-admin');
  await expect(page.locator('#admin-profile-name')).toHaveText('admin@garraonline.com.br');
  await expect(page.locator('#admin-profile-role')).toContainText('Sessão autenticada via Supabase');
  await expect(page.locator('#admin-profile-role')).toContainText('Sessão autenticada via Supabase');
  await page.click('.admin-nav-btn[data-admin="usuarios"]');
  await expect(page.locator('#admin-usuarios-controls')).toContainText('admin@garraonline.com.br');
  const info = await page.evaluate(() => window.GARRA_AUTH_SESSION_INFO);
  expect(info?.session?.user?.email).toBe('admin@garraonline.com.br');
});

test('30 - Admin usuários filtra, adiciona e remove', async ({ page }) => {
  await page.click('#btn-open-admin');
  await page.click('.admin-nav-btn[data-admin="usuarios"]');
  await page.fill('#admin-user-filter', 'BRafaelS');
  await expect(page.locator('#admin-usuarios-list')).toContainText('brunorafael.nocode@gmail.com');
  await expect(page.locator('#admin-usuarios-list tbody tr')).toHaveCount(1);
  await page.fill('#admin-user-filter', '');
  await page.click('#admin-add-user');
  const before = await page.locator('#admin-usuarios-list tbody tr').count();
  await page.click('#admin-usuarios-list [data-remove-user]');
  const after = await page.locator('#admin-usuarios-list tbody tr').count();
  expect(after).toBe(before - 1);
});
