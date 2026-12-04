FROM python:3.11-slim

WORKDIR /app

COPY src/backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/backend/app ./app
COPY VERSION ./VERSION

EXPOSE 8000

# O seed é idempotente (não faz nada se o banco já tiver dados — ver
# app/seed.py), por isso é seguro rodar a cada início de container. Sem
# isso, um deploy que builda só a partir deste Dockerfile (ex.: Render) nunca
# popula o banco — só o docker-compose local fazia isso, via `command:`.
#
# "; " em vez de "&&": se o seed falhar (ex.: problema transitório de conexão
# com o banco gerenciado), o container sobe mesmo assim com a API no ar — o
# erro fica visível nos logs, em vez de travar o container inteiro e deixar
# a plataforma servindo uma versão antiga indefinidamente.
CMD ["sh", "-c", "python -m app.seed; uvicorn app.main:app --host 0.0.0.0 --port 8000"]
