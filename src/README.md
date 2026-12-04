# Código-fonte (`src/`)

Todo o **código-fonte do MVP** deverá ficar dentro desta pasta.

> **Avaliação:** AV2. Na AV1 esta pasta pode permanecer apenas com este arquivo.

## Organização

**Não existe uma estrutura tecnológica obrigatória.** A organização depende das tecnologias escolhidas em [05-arquitetura-e-tecnologias.md](../docs/05-arquitetura-e-tecnologias.md).

Os exemplos abaixo são **apenas ilustrativos**:

**Exemplo 1** — frontend e backend separados:

```text
src/
├── frontend/
├── backend/
└── database/
```

**Exemplo 2** — aplicação web simples:

```text
src/
├── app.py
├── templates/
└── static/
```

**Exemplo 3** — aplicação organizada por componentes:

```text
src/
├── components/
├── pages/
├── services/
└── api/
```

## Boas práticas

- documente no [README principal](../README.md#como-executar-o-projeto) como instalar e executar o projeto;
- registre as dependências em um arquivo apropriado (por exemplo, `requirements.txt`, `package.json` ou equivalente);
- use variáveis de ambiente para configurações sensíveis e forneça um `.env.example` **sem valores reais**;
- **nunca** versione senhas, tokens, chaves de API ou arquivos `.env`;
- não versione pastas geradas automaticamente (`node_modules/`, `venv/`, `build/` etc.) — elas já estão no `.gitignore`.

## Descrição do código

Estrutura adotada (ver [05-arquitetura-e-tecnologias.md](../docs/05-arquitetura-e-tecnologias.md)):

```text
src/
├── backend/        # API REST (FastAPI + SQLAlchemy)
│   └── app/
│       ├── main.py       # endpoints
│       ├── models.py     # entidades do banco (município, indicador, alerta...)
│       ├── schemas.py     # schemas de resposta (Pydantic)
│       ├── priority.py    # cálculo do índice de prioridade (funções puras)
│       └── seed.py        # popula o banco com dados de referência/demonstrativos
└── frontend/       # Aplicação Angular (standalone components) com roteamento
    └── src/app/
        ├── app.component.*          # casca: sidebar, cabeçalho, notificações e <router-outlet>
        ├── app.routes.ts            # rotas: visao-geral, mapa-de-necessidades, indicadores(/:id), priorizacao
        ├── erro.interceptor.ts      # captura qualquer erro de API e dispara toast (CA14)
        ├── visao-geral/             # tela 1 — cartões de indicadores, mapa compacto e exportação de relatório
        ├── mapa-de-necessidades/    # tela 2 — mapa interativo (Leaflet) e filtros de região/nível/camadas
        ├── mapa-municipios/         # widget de mapa compartilhado pelas telas 1 e 2
        ├── indicadores/             # tela 3 — busca de município + painel de gráficos (Chart.js)
        ├── priorizacao/             # tela 4 — quadro kanban (Pendentes/Em Análise/Concluídas), arrastar-e-soltar
        ├── dropdown/, modal/, toast/, empty-state/   # componentes de UI compartilhados entre as telas
        ├── relatorio-pdf.ts         # geração do relatório mensal em PDF (jsPDF, import sob demanda)
        ├── prioridade.ts            # cores/rótulos de prioridade (compartilhado entre telas)
        ├── *.service.ts             # chamadas HTTP à API (municípios, indicadores, alertas, fontes, status)
        └── models/                  # tipos TypeScript equivalentes aos schemas da API

public/pe-municipios.geojson  # malha dos 185 municípios de PE (IBGE), servida como asset estático
```

**Status atual:** as quatro áreas planejadas (RF19) estão implementadas e
navegáveis de ponta a ponta:

1. **Visão Geral** — cartões de indicadores (municípios monitorados,
   prioridade alta, alertas ativos, população), mapa compacto com destaque
   da região em foco, variação dos indicadores no período e exportação do
   resumo mensal (CSV ou PDF).
2. **Mapa de Necessidades** — mapa cartográfico interativo (Leaflet) dos
   185 municípios de Pernambuco, com filtros de Região de Saúde, Nível de
   Prioridade e camadas (ocultar/mostrar municípios sem dados); ao
   selecionar uma região, o mapa reenquadra e destaca a região ativa.
   Municípios sem dado aparecem em cinza, conforme RF17.
3. **Indicadores de Saúde** — busca por município ou Região de Saúde, e o
   painel com gráfico de tendência (Chart.js) por indicador, categoria,
   fonte, data de atualização e aviso de dado demonstrativo.
4. **Priorização** — quadro kanban (Pendentes / Em Análise / Concluídas)
   com arrastar-e-soltar, edição e exclusão com regras de negócio (item
   concluído é travado como registro histórico, com opção de reabrir;
   alerta de gravidade alta não pode ser excluído direto), persistido no
   `localStorage` do navegador — a API ainda não tem endpoint de escrita.

A API expõe `GET /`, `/municipios`, `/municipios/{id}`,
`/municipios/{id}/indicadores`, `/municipios/{id}/tendencias`, `/fontes`,
`/indicadores/variacao`, `/alertas`, `/comparar` e `/regiao-padrao-demo`,
com dados de 7 municípios de Pernambuco inseridos pelo script de seed — ver
[data/README.md](../data/README.md) para a origem e o caráter demonstrativo
desses dados. A ingestão real das bases do DATASUS (PySUS), que hoje é
substituída pelo seed, ainda não foi implementada.

Testes automatizados (backend, frontend, E2E e desempenho) estão descritos
em [tests/README.md](../tests/README.md) e seus resultados em
[docs/08-testes-e-validacao.md](../docs/08-testes-e-validacao.md).

Instruções de instalação e execução estão no
[README principal](../README.md#como-executar-o-projeto).
