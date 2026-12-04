const puppeteer = require('puppeteer-core');

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:4200';
const CHROME_PATH = process.env.E2E_CHROME_PATH ?? '/usr/bin/google-chrome';

/** Abre um browser+página prontos para os testes, com viewport fixo e
 * captura de erros de console/página (falha o teste se algo quebrar em
 * silêncio, em vez de só deixar passar). */
async function abrirPagina({ largura = 1400, altura = 900 } = {}) {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: largura, height: altura });

  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text());
  });

  return { browser, page, erros };
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function irPara(page, rota) {
  await page.goto(`${BASE_URL}${rota}`, { waitUntil: 'networkidle0', timeout: 30000 });
}

/** Clica em uma opção do painel de dropdown aberto cujo texto contém `trecho`. */
async function clicarOpcaoDropdown(page, trecho) {
  return page.evaluate((t) => {
    const opcoes = Array.from(document.querySelectorAll('.dropdown-painel .dropdown-opcao'));
    const alvo = opcoes.find((o) => o.textContent.includes(t));
    if (!alvo) return false;
    alvo.click();
    return true;
  }, trecho);
}

module.exports = { BASE_URL, CHROME_PATH, abrirPagina, esperar, irPara, clicarOpcaoDropdown };
