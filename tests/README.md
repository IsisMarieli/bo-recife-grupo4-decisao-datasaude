# Testes (`tests/`)

Esta pasta reúne os **testes** e os **cenários de validação** do MVP.

> **Avaliação:** AV2. Os resultados devem ser registrados em [08-testes-e-validacao.md](../docs/08-testes-e-validacao.md).

## O que pode existir aqui

- **testes unitários** — verificam partes isoladas do código (funções, classes);
- **testes de integração** — verificam a comunicação entre partes do sistema (por exemplo, API e banco de dados);
- **testes manuais** — roteiros passo a passo executados por uma pessoa;
- **scripts** — automatizações para executar testes ou preparar dados de teste;
- **cenários de validação** — roteiros usados em testes com usuários, questionários e simulações.

## Roteiro de teste manual (modelo)

> Copie este modelo para um novo arquivo (por exemplo, `teste-manual-T01.md`) para cada cenário.

```markdown
# T01 — Nome do cenário

- Requisito relacionado:
- Pré-condições:
- Passos:
  1.
  2.
  3.
- Resultado esperado:
- Resultado obtido:
- Status: Aprovado / Reprovado / Parcial
- Evidência (print, log, link):
```

## Como executar os testes

### Backend (unitário + integração) — `tests/backend/`

```bash
cd src/backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cd ../..
pytest -v   # roda a partir da raiz do repositório (usa pytest.ini)
```

Não depende do Docker Compose — usa um banco SQLite isolado, populado com o mesmo seed usado localmente.

### Frontend (unitário) — `src/frontend/src/app/**/*.spec.ts`

```bash
cd src/frontend
npm install
CHROME_BIN=$(which google-chrome || which chromium) npx ng test --watch=false
```

### Ponta a ponta (E2E) — `tests/e2e/`

Requer a aplicação rodando localmente (`docker compose up` na raiz, ou `ng serve` + backend manual) e um Chrome/Chromium instalado.

```bash
cd tests/e2e
npm install
npm test
```

Por padrão aponta para `http://localhost:4200` e usa `/usr/bin/google-chrome`; para outro caminho/porta, defina `E2E_BASE_URL` e `E2E_CHROME_PATH`.

### Desempenho (CA17) — `tests/performance/`

```bash
cd tests/performance
node medir-latencia.js                                        # contra http://localhost:8000
node medir-latencia.js https://saude-estrategica-api.onrender.com   # contra o backend hospedado
```

Mede p50/p95/max de um conjunto de consultas principais e verifica a meta de p95 ≤ 3s; salva os resultados em `resultados-latencia-*.json`.

> Não utilize dados pessoais reais nos testes. Prefira dados fictícios criados pela equipe e identificados como tal.
