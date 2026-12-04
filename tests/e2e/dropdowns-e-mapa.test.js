const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const { abrirPagina, esperar, irPara, clicarOpcaoDropdown } = require('./helpers');

let contexto;

test('Mapa de Necessidades: dropdowns, destaque de região atual e camadas', async (t) => {
  contexto = await abrirPagina();
  const { page, erros } = contexto;

  await irPara(page, '/mapa-de-necessidades');
  await esperar(800);

  await t.test('existem 3 dropdowns funcionais (Região, Nível, Camadas)', async () => {
    const gatilhos = await page.$$('app-dropdown .dropdown-gatilho');
    assert.equal(gatilhos.length, 3);
  });

  await t.test('selecionar uma Região de Saúde reenquadra o mapa e destaca a região ativa', async () => {
    const gatilhos = await page.$$('app-dropdown .dropdown-gatilho');
    await gatilhos[0].click();
    await esperar(300);
    const selecionou = await clicarOpcaoDropdown(page, 'Agreste');
    assert.ok(selecionou, 'esperado encontrar a opção "Agreste" no dropdown de região');
    await esperar(1000);

    const comBordaAtiva = await page.$$eval('.leaflet-interactive[stroke="#087d69"]', (els) => els.length);
    assert.ok(comBordaAtiva > 0, 'esperado ao menos um município com a borda de região ativa');

    const botaoLimpar = await page.$('.botao-limpar-filtros');
    assert.ok(botaoLimpar, 'esperado o botão "Limpar filtros" aparecer com um filtro ativo');
  });

  // Regressão do bug corrigido: o Leaflet faz merge raso em setStyle(), então
  // ocultar e depois mostrar de novo precisa voltar exatamente ao estado
  // original (ver mapa-municipios.component.ts).
  await t.test('ocultar e depois mostrar municípios sem dados retorna ao estado original (regressão)', async () => {
    await page.click('.botao-limpar-filtros');
    await esperar(500);

    const contarVisiveis = () =>
      page.$$eval('.leaflet-interactive', (paths) =>
        paths.filter((p) => !(p.getAttribute('stroke') === 'none' && p.getAttribute('fill') === 'none')).length,
      );

    const antes = await contarVisiveis();
    assert.equal(antes, 185, 'esperado os 185 municípios visíveis antes de ocultar');

    const gatilhos = await page.$$('app-dropdown .dropdown-gatilho');
    await gatilhos[2].click();
    await esperar(300);
    await clicarOpcaoDropdown(page, 'Ocultar');
    await esperar(600);

    const ocultando = await contarVisiveis();
    assert.ok(ocultando < antes, 'esperado menos municípios visíveis após ocultar os sem dados');

    const gatilhos2 = await page.$$('app-dropdown .dropdown-gatilho');
    await gatilhos2[2].click();
    await esperar(300);
    await clicarOpcaoDropdown(page, 'Mostrar todos');
    await esperar(600);

    const depois = await contarVisiveis();
    assert.equal(depois, 185, 'esperado os 185 municípios visíveis de volta após "Mostrar todos"');
  });

  await t.test('Nível de Prioridade filtra o mapa', async () => {
    const gatilhos = await page.$$('app-dropdown .dropdown-gatilho');
    await gatilhos[1].click();
    await esperar(300);
    const selecionou = await clicarOpcaoDropdown(page, 'Alta');
    assert.ok(selecionou);
    await esperar(600);
    const rotuloGatilho = await page.evaluate(
      () => document.querySelectorAll('app-dropdown .dropdown-rotulo')[1]?.textContent?.trim(),
    );
    assert.equal(rotuloGatilho, 'Alta');
  });

  await t.test('nenhum erro de console/página', () => {
    assert.deepEqual(erros, []);
  });
});

after(async () => {
  await contexto?.browser.close();
});
