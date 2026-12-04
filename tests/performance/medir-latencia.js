// CA17 — Desempenho: mede o tempo de resposta de um conjunto representativo
// de consultas principais e verifica a meta de até 3s no percentil 95 (p95).
// Uso: node medir-latencia.js [URL_BASE] (padrão: http://localhost:8000)
const fs = require('node:fs');
const path = require('node:path');

const URL_BASE = process.argv[2] ?? process.env.PERF_BASE_URL ?? 'http://localhost:8000';
const REPETICOES = 20;
const META_P95_MS = 3000;

// Consultas principais do sistema (as mesmas que a interface faz de verdade
// ao carregar a Visão Geral e a tela de Indicadores de um município).
const CONSULTAS = [
  { nome: 'Status da API', rota: '/' },
  { nome: 'Listar municípios', rota: '/municipios' },
  { nome: 'Listar alertas', rota: '/alertas' },
  { nome: 'Variação de indicadores (6 meses)', rota: '/indicadores/variacao?meses=6' },
  { nome: 'Indicadores de um município (Recife)', rota: '/municipios/1/indicadores' },
  { nome: 'Região padrão (demo)', rota: '/regiao-padrao-demo' },
];

function percentil(valoresOrdenados, p) {
  const indice = Math.ceil((p / 100) * valoresOrdenados.length) - 1;
  return valoresOrdenados[Math.max(0, Math.min(indice, valoresOrdenados.length - 1))];
}

async function medir(rota) {
  const tempos = [];
  // 1 requisição de aquecimento (fora da amostra) — evita que a 1ª conexão
  // TCP/TLS distorça a amostra "a quente".
  await fetch(`${URL_BASE}${rota}`).catch(() => {});

  for (let i = 0; i < REPETICOES; i++) {
    const inicio = performance.now();
    try {
      const resposta = await fetch(`${URL_BASE}${rota}`);
      await resposta.arrayBuffer();
      if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`);
      }
    } catch (erro) {
      tempos.push({ erro: String(erro) });
      continue;
    }
    tempos.push({ ms: performance.now() - inicio });
  }
  return tempos;
}

async function main() {
  console.log(`Medindo latência contra: ${URL_BASE}`);
  console.log(`${REPETICOES} requisições por consulta (após 1 de aquecimento), meta p95 ≤ ${META_P95_MS}ms\n`);

  const resultados = [];

  for (const consulta of CONSULTAS) {
    const amostras = await medir(consulta.rota);
    const validas = amostras.filter((a) => a.ms !== undefined).map((a) => a.ms);
    const erros = amostras.filter((a) => a.erro);

    if (validas.length === 0) {
      console.log(`✘ ${consulta.nome} (${consulta.rota}) — todas as ${REPETICOES} requisições falharam`);
      resultados.push({ ...consulta, erro: true, mensagens: erros.map((e) => e.erro) });
      continue;
    }

    validas.sort((a, b) => a - b);
    const p50 = percentil(validas, 50);
    const p95 = percentil(validas, 95);
    const max = validas[validas.length - 1];
    const passou = p95 <= META_P95_MS;

    console.log(
      `${passou ? '✔' : '✘'} ${consulta.nome.padEnd(38)} p50=${p50.toFixed(0)}ms  p95=${p95.toFixed(0)}ms  max=${max.toFixed(0)}ms` +
        (erros.length ? `  (${erros.length} falha(s))` : ''),
    );

    resultados.push({
      ...consulta,
      amostras: validas.length,
      falhas: erros.length,
      p50_ms: Math.round(p50),
      p95_ms: Math.round(p95),
      max_ms: Math.round(max),
      passouMeta: passou,
    });
  }

  const relatorio = {
    geradoEm: new Date().toISOString(),
    urlBase: URL_BASE,
    metaP95Ms: META_P95_MS,
    repeticoesPorConsulta: REPETICOES,
    resultados,
  };

  const nomeArquivo = `resultados-latencia-${URL_BASE.includes('localhost') ? 'local' : 'hospedado'}.json`;
  fs.writeFileSync(path.join(__dirname, nomeArquivo), JSON.stringify(relatorio, null, 2));
  console.log(`\nResultados salvos em tests/performance/${nomeArquivo}`);

  const algumaFalhouMeta = resultados.some((r) => r.erro || r.passouMeta === false);
  process.exit(algumaFalhouMeta ? 1 : 0);
}

main();
