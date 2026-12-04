const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const { abrirPagina, esperar, irPara } = require('./helpers');

let contexto;

test('Priorização: arrastar-e-soltar, editar, excluir e reabrir', async (t) => {
  contexto = await abrirPagina();
  const { page, erros } = contexto;

  await page.evaluateOnNewDocument(() => localStorage.clear());
  await irPara(page, '/priorizacao');
  await esperar(800);

  await t.test('alerta pendente de gravidade alta não pode ser excluído diretamente', async () => {
    const bloqueado = await page.evaluate(() => {
      const cartoes = Array.from(document.querySelectorAll('#lista-pendente .cartao-pendente'));
      for (const c of cartoes) {
        if (c.querySelector('.cartao-pendente-categoria')?.textContent.includes('Alta')) {
          return c.querySelector('.cartao-acao-perigo')?.disabled;
        }
      }
      return null;
    });
    assert.equal(bloqueado, true);
  });

  await t.test('arrastar um cartão de Pendentes para Em Análise move e persiste', async () => {
    const antes = await page.evaluate(() => ({
      pendentes: document.querySelectorAll('#lista-pendente .cartao-pendente').length,
      analise: document.querySelectorAll('#lista-em-analise .cartao-pendente').length,
    }));

    const alca = await page.$('#lista-pendente .cartao-pendente-alca');
    const colunaDestino = await page.$('#lista-em-analise');
    const origem = await alca.boundingBox();
    const destino = await colunaDestino.boundingBox();

    await page.mouse.move(origem.x + origem.width / 2, origem.y + origem.height / 2);
    await page.mouse.down();
    await page.mouse.move(origem.x + 40, origem.y + 20, { steps: 5 });
    await esperar(150);
    await page.mouse.move(destino.x + destino.width / 2, destino.y + 80, { steps: 15 });
    await esperar(150);
    await page.mouse.up();
    await esperar(600);

    const depois = await page.evaluate(() => ({
      pendentes: document.querySelectorAll('#lista-pendente .cartao-pendente').length,
      analise: document.querySelectorAll('#lista-em-analise .cartao-pendente').length,
    }));
    assert.equal(depois.pendentes, antes.pendentes - 1);
    assert.equal(depois.analise, antes.analise + 1);

    const persistido = await page.evaluate(() => localStorage.getItem('saude-estrategica:priorizacao'));
    assert.ok(persistido, 'esperado o estado ter sido salvo no localStorage');
  });

  await t.test('editar um item (modal) salva responsável e observação', async () => {
    await page.evaluate(() => {
      document.querySelectorAll('#lista-em-analise .cartao-pendente-acoes')[0].children[1].click();
    });
    await esperar(400);
    const modalAbriu = await page.$('app-modal');
    assert.ok(modalAbriu, 'esperado o modal de edição abrir');

    await page.type('.campo input[type="text"]', 'Equipe E2E');
    await page.click('.modal-botao-primario');
    await esperar(400);

    const responsavel = await page.$eval('.cartao-pendente-responsavel', (el) => el.textContent?.trim());
    assert.equal(responsavel, 'Responsável: Equipe E2E');
  });

  await t.test('excluir (não bloqueado) abre confirmação e remove ao confirmar', async () => {
    const antes = await page.$$eval('.cartao-pendente', (els) => els.length);

    const abriuConfirmacao = await page.evaluate(() => {
      const botoes = Array.from(document.querySelectorAll('.cartao-acao-perigo'));
      const alvo = botoes.find((b) => !b.disabled);
      if (!alvo) return false;
      alvo.click();
      return true;
    });
    assert.ok(abriuConfirmacao);
    await esperar(300);
    assert.ok(await page.$('.texto-confirmacao'));

    await page.click('.modal-botao-perigo');
    await esperar(400);

    const depois = await page.$$eval('.cartao-pendente', (els) => els.length);
    assert.equal(depois, antes - 1);
  });

  await t.test('reabrir um item concluído move de volta para Em Análise', async () => {
    // move o primeiro pendente para Concluída via o modal de edição
    await page.evaluate(() => {
      document.querySelectorAll('#lista-pendente .cartao-pendente-acoes')[0].children[1].click();
    });
    await esperar(300);
    await page.click('app-dropdown .dropdown-gatilho');
    await esperar(300);
    const marcouConcluida = await page.evaluate(() => {
      const opcoes = Array.from(document.querySelectorAll('.dropdown-painel .dropdown-opcao'));
      const alvo = opcoes.find((o) => o.textContent.includes('Concluída'));
      if (!alvo) return false;
      alvo.click();
      return true;
    });
    assert.ok(marcouConcluida);
    await page.click('.modal-botao-primario');
    await esperar(400);

    const temCadeado = await page.$('.cartao-pendente-cadeado');
    assert.ok(temCadeado, 'esperado o ícone de cadeado no item concluído');

    const analiseAntes = await page.$$eval('#lista-em-analise .cartao-pendente', (els) => els.length);

    await page.evaluate(() => {
      document.querySelectorAll('#lista-concluida .cartao-pendente-acoes')[0].children[1].click();
    });
    await esperar(300);
    assert.ok(await page.$('.texto-confirmacao'));
    await page.click('.modal-botao-primario');
    await esperar(400);

    const analiseDepois = await page.$$eval('#lista-em-analise .cartao-pendente', (els) => els.length);
    assert.equal(analiseDepois, analiseAntes + 1);
  });

  await t.test('nenhum erro de console/página durante o fluxo', () => {
    assert.deepEqual(erros, []);
  });
});

after(async () => {
  await contexto?.browser.close();
});
