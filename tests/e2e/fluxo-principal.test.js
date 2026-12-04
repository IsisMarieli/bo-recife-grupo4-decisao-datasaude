const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const { abrirPagina, esperar, irPara } = require('./helpers');

let contexto;

test('fluxo principal: navegação pelas 4 áreas', async (t) => {
  contexto = await abrirPagina();
  const { page, erros } = contexto;

  await t.test('Visão Geral carrega com os cartões de indicadores', async () => {
    await irPara(page, '/visao-geral');
    await esperar(600);
    const titulo = await page.$eval('h1', (el) => el.textContent?.trim());
    assert.equal(titulo, 'Painel estadual de apoio à gestão');
    const cartoes = await page.$$('.cartao-indicador');
    assert.ok(cartoes.length >= 4, 'esperado ao menos 4 cartões de indicador');
  });

  // CA15: usuário consegue identificar as 4 áreas planejadas navegando pela
  // barra lateral.
  await t.test('as 4 áreas (CA15) estão presentes e navegáveis pela sidebar', async () => {
    const rotulos = await page.$$eval('nav a', (links) =>
      links.map((a) => a.textContent?.trim().replace(/\s*\d+$/, '').trim()),
    );
    assert.deepEqual(rotulos, ['Visão Geral', 'Mapa de Necessidades', 'Indicadores', 'Priorização']);
  });

  await t.test('Mapa de Necessidades carrega o mapa interativo', async () => {
    await page.click('nav a[routerLink="/mapa-de-necessidades"]');
    await esperar(1000);
    assert.match(page.url(), /\/mapa-de-necessidades$/);
    const paths = await page.$$('.leaflet-interactive');
    assert.ok(paths.length > 100, 'esperado o mapa desenhar os 185 municípios de PE');
  });

  await t.test('Indicadores mostra o estado vazio inicial até escolher um município', async () => {
    await page.click('nav a[routerLink="/indicadores"]');
    await esperar(800);
    assert.match(page.url(), /\/indicadores$/);
    const estadoVazio = await page.$('.empty-state-titulo');
    assert.ok(estadoVazio, 'esperado o estado vazio inicial (nenhum município selecionado ainda)');
  });

  await t.test('Priorização mostra o quadro kanban com as 3 colunas', async () => {
    await page.click('nav a[routerLink="/priorizacao"]');
    await esperar(800);
    assert.match(page.url(), /\/priorizacao$/);
    const colunas = await page.$$eval('.coluna-cabecalho span:first-child', (els) =>
      els.map((e) => e.textContent?.replace(/\s*\(\d+\)/, '').trim()),
    );
    assert.deepEqual(colunas, ['Pendentes', 'Em Análise', 'Concluídas']);
  });

  await t.test('nenhum erro de console/página durante a navegação', () => {
    assert.deepEqual(erros, []);
  });
});

after(async () => {
  await contexto?.browser.close();
});
