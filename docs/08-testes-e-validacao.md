# Testes e validação

> Referenciado pelos critérios de aceite CA09–CA18 em [04-requisitos.md](04-requisitos.md). Este documento registra o que foi testado, como, e os resultados obtidos — não repete instruções de execução, que ficam em [`tests/README.md`](../tests/README.md).

## Resumo

| Camada | Ferramenta | Testes | Resultado |
|---|---|---|---|
| Backend (unitário + integração) | pytest | 30 | ✅ 30/30 |
| Frontend (unitário) | Karma/Jasmine | 107 | ✅ 107/107 |
| Ponta a ponta (E2E) | Puppeteer + `node:test` | 38 | ✅ 38/38 |
| Desempenho (CA17) | script próprio (`tests/performance`) | 6 consultas × 2 ambientes | ver [seção dedicada](#desempenho-ca17) |

Todos os testes automatizados citados aqui podem ser re-executados a qualquer momento seguindo [`tests/README.md`](../tests/README.md).

## Backend — unitário e integração

`tests/backend/` (pytest), contra um banco SQLite isolado populado com o mesmo seed usado localmente — não depende do Docker Compose rodando.

- **Unitário**: `test_priority.py` cobre o algoritmo de classificação de prioridade (`app/priority.py`) isoladamente, incluindo os limites exatos de corte entre baixa/média/alta e o caso de dicionário vazio (não inventa classificação sem dado).
- **Integração**: todos os endpoints (`/municipios`, `/alertas`, `/indicadores`, `/indicadores/variacao`, `/comparar`, `/regiao-padrao-demo`, `/`) via `TestClient`, incluindo:
  - `test_municipio_inexistente_retorna_404_em_vez_de_inventar_dado` — evidência direta de **CA10**.
  - `test_valores_dos_indicadores_sao_marcados_como_demonstrativos` — evidência direta de **CA11**.

Resultado: **30 passed** (`pytest -v`, ~0.2s).

## Frontend — unitário

`src/frontend/src/app/**/*.spec.ts` (Karma/Jasmine, Chrome headless — configuração em `karma.conf.js`).

Cobertura por área:
- **Lógica pura**: `prioridade.ts` (cores/rótulos de prioridade).
- **Componentes compartilhados**: `DropdownComponent` (seleção, limpar, opção desabilitada, fechar ao clicar fora/Esc), `ModalComponent` (fechar via Esc/backdrop/botão), `EmptyStateComponent` (ilustração por tipo), `ToastService` (fila, dispensar, auto-dispensa em 6s) e `erroInterceptor` (mensagem correta por status HTTP, não engole o erro).
- **Telas**: `VisaoGeralComponent` (totais filtrados, `competencia`, `alertaDestaque`, exportação CSV/PDF do relatório mensal com conteúdo real verificado), `MapaDeNecessidadesComponent` e `IndicadoresPageComponent` (filtros, busca combinada região+texto, agrupamento por categoria).
- **Regras de negócio da Priorização** (`PriorizacaoComponent`) — a parte mais sensível do sistema:
  - item concluído não pode ser editado/excluído/arrastado para outra coluna;
  - alerta pendente de gravidade alta não pode ser excluído diretamente;
  - reabertura move de Concluída para Em Análise e libera edição/exclusão de novo;
  - persistência em `localStorage` (grava, restaura, ignora JSON corrompido, avisa por toast se `setItem` falhar).

Resultado: **107 passed** (`ng test`, ~0.8s).

> **Limitação conhecida**: a função `baixarPdf()` tem um branch de tratamento de erro (toast quando a geração do PDF falha) que não é coberto por teste automatizado — o jsPDF dispara o download de forma assíncrona (`setTimeout` + `dispatchEvent`, fora da promise que o código consegue interceptar), então o único cenário real que o `try/catch` cobre é falha no carregamento do chunk do jsPDF, difícil de simular de forma realista em ambiente de teste empacotado. Validado manualmente em vez disso.

## Ponta a ponta (E2E)

`tests/e2e/` (Puppeteer-core dirigindo um Chrome real headless, `node:test` como runner — sem dependência de framework de teste adicional).

- `fluxo-principal.test.js` — navegação pelas 4 áreas (**CA15**: confirma que as quatro ficam identificáveis e navegáveis pela barra lateral).
- `dropdowns-e-mapa.test.js` — filtros de Região/Nível/Camadas no Mapa de Necessidades, destaque e reenquadramento da região ativa, e um teste de regressão específico para o bug de "ocultar/mostrar municípios sem dados" corrigido durante o desenvolvimento (o Leaflet faz *merge* raso em `setStyle()`).
- `priorizacao.test.js` — arrastar-e-soltar entre colunas, bloqueio de exclusão de alerta de gravidade alta, editar (modal), excluir (confirmação), reabrir item concluído — fluxo completo, com persistência verificada.
- `responsividade.test.js` — **CA16**: varre as 4 telas em 4 larguras (390/768/1280/1920px) e falha se houver overflow horizontal em qualquer combinação.

Resultado: **38 passed**, zero erros de console/página em qualquer teste.

## Desempenho (CA17)

Script `tests/performance/medir-latencia.js`: 20 requisições por consulta (após 1 de aquecimento), meta de **p95 ≤ 3000ms**, contra 6 consultas principais (as mesmas que a interface faz de verdade ao carregar a Visão Geral e a tela de Indicadores de um município).

### Ambiente local (Docker Compose, Postgres local)

| Consulta | p50 | p95 | max |
|---|---|---|---|
| Status da API | 2ms | 4ms | 8ms |
| Listar municípios | 2ms | 7ms | 8ms |
| Listar alertas | 2ms | 2ms | 2ms |
| Variação de indicadores (6 meses) | 2ms | 3ms | 3ms |
| Indicadores de um município | 3ms | 4ms | 4ms |
| Região padrão (demo) | 2ms | 2ms | 2ms |

Todas as 6 consultas **dentro da meta**, com folga ampla (ordens de grandeza abaixo de 3s).

### Ambiente hospedado (Render, `saude-estrategica-api.onrender.com`)

| Consulta | p50 | p95 | max |
|---|---|---|---|
| Status da API | 241ms | 403ms | 605ms |
| Listar municípios | 409ms | 509ms | 554ms |
| Listar alertas | 399ms | 457ms | 566ms |
| Variação de indicadores (6 meses) | 369ms | 573ms | 598ms |
| Indicadores de um município | — | — | **falhou: HTTP 404** |
| Região padrão (demo) | — | — | **falhou: HTTP 404** |

**Achado durante este teste**: as duas últimas consultas falhavam porque o banco do backend hospedado estava **vazio** (`/municipios` retornava `[]`) — o `Dockerfile` do backend nunca rodava o seed; isso só acontecia localmente via `command:` do `docker-compose.yml`, que o Render não usa (builda direto do Dockerfile). **Corrigido** (`src/backend/Dockerfile` agora roda `python -m app.seed` antes do `uvicorn`, operação idempotente — não faz nada se o banco já tiver dados). Validado localmente simulando um banco novo do zero com a imagem gerada pelo Dockerfile corrigido: populou os 7 municípios corretamente. Pendente de novo deploy no Render para refletir ao vivo.

As 4 consultas que já respondiam ficaram **dentro da meta de 3s** mesmo pela rede real (p95 entre 403ms e 573ms).

**Limitação conhecida**: o Render free tier "dorme" o serviço após inatividade; a primeira requisição depois disso pode levar dezenas de segundos para acordar o processo. Essa medição foi feita com o serviço já aquecido (requisições recentes antes do teste) — o cenário de *cold start* não foi medido e é um risco real para a meta de 3s na prática, não coberto por este teste.

## Mapeamento dos critérios de aceite

| Critério | Evidência |
|---|---|
| CA09 — Atualização dos dados | Data da fonte exibida no cabeçalho e por indicador (`Atualizado em: ...`); não coberto por teste automatizado dedicado. |
| CA10 — Dados indisponíveis | `test_municipio_inexistente_retorna_404_em_vez_de_inventar_dado` (backend); estado vazio (`EmptyStateComponent`) coberto por spec dedicado e usado em todas as telas dependentes de filtro. |
| CA11 — Dados simulados | `test_valores_dos_indicadores_sao_marcados_como_demonstrativos` (backend); flag `demonstrativo` propagada da API até a UI. |
| CA12 — Priorização territorial | `priorizacao.test.js` (E2E) e specs de `PriorizacaoComponent`; critérios do índice descritos na barra lateral, visível também na tela de Priorização. |
| CA13 — Fundamentação da prioridade | Pontuação e metodologia visíveis na barra lateral ("Como o índice é calculado") em todas as telas. |
| CA14 — Mensagens de erro | `erro.interceptor.spec.ts` (mensagem correta por status HTTP) + toast global testado em `priorizacao.component.spec.ts` para as regras de negócio bloqueadas. |
| CA15 — Organização dos módulos | `fluxo-principal.test.js` (E2E), subteste dedicado. |
| CA16 — Responsividade | `responsividade.test.js` (E2E), 16 combinações de tela × rota, zero overflow. Acessibilidade (contraste, foco por teclado) validada manualmente ao longo do desenvolvimento, não por teste automatizado. |
| CA17 — Desempenho | Seção [Desempenho](#desempenho-ca17) acima. |
| CA18 — Registro da validação | Este documento. |

## Limitações conhecidas (gerais, não só de teste)

- Os 3 indicadores de saúde são **dados demonstrativos** gerados por `app/seed.py` (semente fixa), não dados reais do DATASUS — pendência documentada em [`data/README.md`](../data/README.md).
- A Priorização (mover/editar/excluir/reabrir) persiste só em `localStorage` do navegador — a API é somente leitura, não há endpoint de escrita; o estado não é compartilhado entre usuários nem sobrevive a limpar o navegador.
- Cold start do Render free tier (ver seção de Desempenho) não medido.
- Acessibilidade (CA16) validada manualmente (contraste, navegação por teclado nas abas), não por teste automatizado.
