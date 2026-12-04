const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const { abrirPagina, esperar, irPara } = require('./helpers');

// CA16: a plataforma precisa ser avaliada em diferentes tamanhos de tela.
const LARGURAS = [390, 768, 1280, 1920];
const ROTAS = ['/visao-geral', '/mapa-de-necessidades', '/indicadores', '/priorizacao'];

let contexto;

test('CA16 — responsividade: sem overflow horizontal em nenhuma combinação de tela x rota', async (t) => {
  contexto = await abrirPagina();
  const { page, erros } = contexto;

  for (const largura of LARGURAS) {
    await page.setViewport({ width: largura, height: 900 });
    for (const rota of ROTAS) {
      await t.test(`${rota} @ ${largura}px`, async () => {
        await irPara(page, rota);
        await esperar(400);
        const temOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        assert.equal(temOverflow, false, `overflow horizontal detectado em ${rota} @ ${largura}px`);
      });
    }
  }

  await t.test('nenhum erro de console/página em nenhuma combinação', () => {
    assert.deepEqual(erros, []);
  });
});

after(async () => {
  await contexto?.browser.close();
});
