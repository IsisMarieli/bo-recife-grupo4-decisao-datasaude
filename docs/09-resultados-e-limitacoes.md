# Resultados e limitações

> Referenciado pelos critérios de aceite CA09–CA18 em [04-requisitos.md](04-requisitos.md) e pelo checklist da AV2. Complementa [08-testes-e-validacao.md](08-testes-e-validacao.md) (que registra *como* foi testado) com uma visão geral do que foi efetivamente entregue frente ao planejado em [06-planejamento-do-mvp.md](06-planejamento-do-mvp.md), e das limitações conhecidas do MVP como um todo.

## Planejado × entregue

| Funcionalidade obrigatória (planejada na AV1) | Situação |
|---|---|
| Visão Geral (Dashboard Estadual) | ✅ Entregue |
| Mapa de Necessidades interativo, com filtros regionais | ✅ Entregue — filtros de Região de Saúde, Nível de Prioridade e camadas |
| Indicadores de Saúde com gráficos de tendência | ✅ Entregue |
| Priorização com critérios e fluxo de trabalho (Pendentes/Em Análise/Concluídas) | ✅ Entregue |
| **Pipeline de ingestão de dados do DATASUS e do IBGE no PostgreSQL** | ❌ **Não entregue** — ver [Limitações](#limitações-conhecidas) |

O planejamento também listava explicitamente itens **fora** do escopo do MVP. Dois deles acabaram sendo entregues mesmo assim, por já serem viáveis dentro do tempo disponível:

| Item previsto como fora de escopo | Situação real |
|---|---|
| Exportação de relatórios em PDF/CSV | ✅ Entregue (relatório mensal da Visão Geral, com a identidade visual do sistema no PDF) |
| Atribuição de responsáveis e alteração de status dos encaminhamentos (planejado só como exibição) | ✅ Entregue (CRUD completo: mover por arrastar-e-soltar, editar responsável/observações, excluir, reabrir) |
| Sistema de login e perfis por UBS | ❌ Não entregue (mantido fora de escopo, como planejado) |
| Recorte por bairro/distrito sanitário | ❌ Não entregue (mantido no nível de município, como planejado) |
| Índice de prioridade com pesos ajustáveis | ❌ Não entregue (pesos fixos: 60% incidência de arboviroses, 40% ocupação de leitos) |

## Resultados por área

- **Visão Geral** — cartões de indicadores, mapa compacto com destaque da região em foco, variação dos indicadores no período e exportação do resumo mensal (CSV ou PDF, à escolha).
- **Mapa de Necessidades** — mapa interativo (Leaflet) dos 185 municípios de Pernambuco; ao selecionar uma Região de Saúde, o mapa reenquadra e destaca a região ativa; filtro de nível de prioridade e de camadas (ocultar/mostrar municípios sem dado).
- **Indicadores de Saúde** — busca por município ou região, gráficos de tendência por indicador (Chart.js), com fonte e data de atualização sempre visíveis (CA09).
- **Priorização** — quadro kanban completo com arrastar-e-soltar, edição, exclusão e reabertura, com regras de negócio para evitar perda acidental de alertas críticos (ver [08-testes-e-validacao.md](08-testes-e-validacao.md)).
- **Hospedagem** — backend e frontend publicados no Render (`saude-estrategica-api.onrender.com` e `saude-estrategica-frontend.onrender.com`), com deploy automático a partir do GitHub.
- **Testes automatizados** — 30 testes de backend, 107 de frontend e 38 E2E, todos passando; ver [08-testes-e-validacao.md](08-testes-e-validacao.md) para detalhes e os resultados de desempenho (CA17).

## Limitações conhecidas

- **Dados demonstrativos, não reais** — a pipeline de ingestão do DATASUS/IBGE (PySUS), planejada para a AV2, não foi implementada. Os 3 indicadores de saúde são gerados por `app/seed.py` com semente fixa, claramente identificados como demonstrativos na interface e na API (campo `demonstrativo`, CA11) — ver [data/README.md](../data/README.md) para a pendência detalhada de cada base.
- **Priorização sem persistência no backend** — a API é somente leitura (só `GET`); mover/editar/excluir/reabrir um item de Priorização é salvo apenas no `localStorage` do navegador. O estado não é compartilhado entre usuários nem sobrevive a limpar os dados do navegador.
- **Hospedagem em plano gratuito (Render)** — o serviço pode "dormir" após um período de inatividade; a primeira requisição depois disso pode demorar bem mais que o normal para responder (não medido neste ciclo de testes — ver limitação equivalente em [08-testes-e-validacao.md](08-testes-e-validacao.md)).
- **Sem autenticação** — todos os endpoints são públicos, como planejado para esta fase; não há perfis de usuário nem permissões por região/UBS.
- **Protótipo no Figma** — não há confirmação de que o protótipo foi atualizado para refletir o estado final da interface implementada.
