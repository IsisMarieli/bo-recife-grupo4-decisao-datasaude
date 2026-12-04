import os
from pathlib import Path
from typing import List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from . import models, schemas
from .database import Base, engine, get_db
from .seed import seed as rodar_seed

# Só configurada manualmente no provedor de hospedagem (nunca neste
# repositório) — ver endpoint POST /admin/seed, usado quando o início
# automático do container não roda o seed (ex.: start command do provedor
# sobrescrevendo o CMD da imagem Docker).
SEED_SECRET = os.getenv("SEED_SECRET")

Base.metadata.create_all(bind=engine)


def _ler_versao() -> str:
    """Lê o arquivo VERSION da raiz do repositório.

    Funciona tanto rodando localmente (VERSION fica alguns níveis acima de
    src/backend/app/) quanto no container Docker (VERSION é copiado para
    /app/VERSION, um nível acima de app/) — por isso sobe a árvore de
    diretórios procurando o arquivo, em vez de fixar um caminho relativo.
    """
    atual = Path(__file__).resolve().parent
    for _ in range(5):
        candidato = atual / "VERSION"
        if candidato.exists():
            return candidato.read_text().strip()
        atual = atual.parent
    return "0.0.0"


VERSAO = _ler_versao()

app = FastAPI(
    title="Saúde Estratégica API",
    description=(
        "API de indicadores territoriais de saúde (MVP em construção). "
        "Nesta etapa, os valores dos indicadores exibidos são demonstrativos "
        "(ver RF18 em docs/04-requisitos.md)."
    ),
    version=VERSAO,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "https://saude-estrategica-frontend.onrender.com",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _com_prioridade(municipio: models.Municipio) -> schemas.MunicipioOut:
    out = schemas.MunicipioOut.model_validate(municipio)
    if municipio.classificacoes:
        mais_recente = max(municipio.classificacoes, key=lambda c: c.periodo)
        out.prioridade = schemas.ClassificacaoPrioridadeOut.model_validate(mais_recente)
    return out


def _carregar_municipios(db: Session):
    return db.query(models.Municipio).options(
        joinedload(models.Municipio.regiao_saude),
        joinedload(models.Municipio.classificacoes),
    )


@app.get("/", tags=["status"])
def raiz():
    return {
        "projeto": "Saúde Estratégica",
        "versao": VERSAO,
        "status": "MVP em construção (AV2)",
        "aviso": "Os valores de indicadores exibidos nesta versão são demonstrativos.",
    }


@app.get("/municipios", response_model=List[schemas.MunicipioOut], tags=["municipios"])
def listar_municipios(db: Session = Depends(get_db)):
    municipios = _carregar_municipios(db).order_by(models.Municipio.nome).all()
    return [_com_prioridade(m) for m in municipios]


@app.get("/municipios/{municipio_id}", response_model=schemas.MunicipioOut, tags=["municipios"])
def obter_municipio(municipio_id: int, db: Session = Depends(get_db)):
    municipio = _carregar_municipios(db).filter(models.Municipio.id == municipio_id).first()
    if not municipio:
        raise HTTPException(status_code=404, detail="Município não encontrado.")
    return _com_prioridade(municipio)


@app.get(
    "/municipios/{municipio_id}/indicadores",
    response_model=List[schemas.IndicadorOut],
    tags=["indicadores"],
)
def listar_indicadores(
    municipio_id: int,
    periodo: Optional[str] = Query(None, description="Período no formato AAAA-MM"),
    fonte: Optional[str] = Query(None, description="Nome da fonte de dados (ex.: SINAN)"),
    db: Session = Depends(get_db),
):
    municipio = db.query(models.Municipio).filter(models.Municipio.id == municipio_id).first()
    if not municipio:
        raise HTTPException(status_code=404, detail="Município não encontrado.")

    query = db.query(models.Indicador).options(
        joinedload(models.Indicador.fonte), joinedload(models.Indicador.valores)
    )
    if fonte:
        query = query.join(models.FonteDados).filter(models.FonteDados.nome.ilike(fonte))

    resultado = []
    for indicador in query.all():
        valores = [v for v in indicador.valores if v.municipio_id == municipio_id]
        if periodo:
            valores = [v for v in valores if v.periodo == periodo]
        if not valores:
            continue
        out = schemas.IndicadorOut.model_validate(indicador)
        out.valores = [
            schemas.ValorIndicadorOut.model_validate(v)
            for v in sorted(valores, key=lambda v: v.periodo)
        ]
        resultado.append(out)
    return resultado


@app.get(
    "/municipios/{municipio_id}/tendencias",
    response_model=schemas.IndicadorOut,
    tags=["indicadores"],
)
def obter_tendencia(municipio_id: int, indicador_id: int, db: Session = Depends(get_db)):
    indicador = (
        db.query(models.Indicador)
        .options(joinedload(models.Indicador.fonte))
        .filter(models.Indicador.id == indicador_id)
        .first()
    )
    if not indicador:
        raise HTTPException(status_code=404, detail="Indicador não encontrado.")

    valores = (
        db.query(models.ValorIndicador)
        .filter(
            models.ValorIndicador.indicador_id == indicador_id,
            models.ValorIndicador.municipio_id == municipio_id,
        )
        .order_by(models.ValorIndicador.periodo)
        .all()
    )
    if not valores:
        raise HTTPException(
            status_code=404,
            detail="Não há série histórica disponível para esse indicador e município.",
        )

    out = schemas.IndicadorOut.model_validate(indicador)
    out.valores = [schemas.ValorIndicadorOut.model_validate(v) for v in valores]
    return out


@app.get("/fontes", response_model=List[schemas.FonteDadosOut], tags=["status"])
def listar_fontes(db: Session = Depends(get_db)):
    return db.query(models.FonteDados).order_by(desc(models.FonteDados.data_ultima_atualizacao)).all()


@app.get(
    "/indicadores/variacao",
    response_model=List[schemas.VariacaoIndicadorOut],
    tags=["indicadores"],
)
def variacao_indicadores(
    municipio_id: Optional[int] = Query(None, description="Restringe a variação a um único município"),
    meses: int = Query(
        6, ge=1, le=6, description="Janela de meses usada como referência para a comparação"
    ),
    db: Session = Depends(get_db),
):
    """Variação percentual da média (ou do valor do município, se filtrado),
    comparando o último período disponível com o período 'meses' atrás."""
    indicadores = db.query(models.Indicador).options(joinedload(models.Indicador.valores)).all()

    resultado = []
    for indicador in indicadores:
        valores = indicador.valores
        if municipio_id:
            valores = [v for v in valores if v.municipio_id == municipio_id]

        por_periodo: dict[str, list[float]] = {}
        for valor in valores:
            por_periodo.setdefault(valor.periodo, []).append(valor.valor)

        periodos = sorted(por_periodo)
        if len(periodos) < 2:
            continue

        janela = min(meses, len(periodos) - 1)
        medias = {p: sum(vs) / len(vs) for p, vs in por_periodo.items()}
        atual, anterior = medias[periodos[-1]], medias[periodos[-1 - janela]]
        variacao = ((atual - anterior) / anterior * 100) if anterior else 0.0

        resultado.append(
            schemas.VariacaoIndicadorOut(
                indicador_id=indicador.id,
                nome=indicador.nome,
                nome_curto=indicador.nome_curto,
                unidade=indicador.unidade,
                periodo_atual=periodos[-1],
                valor_medio_atual=round(atual, 2),
                variacao_percentual=round(variacao, 1),
            )
        )
    return resultado


@app.get("/alertas", response_model=List[schemas.AlertaOut], tags=["alertas"])
def listar_alertas(municipio_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Alerta).options(
        joinedload(models.Alerta.indicador).joinedload(models.Indicador.fonte)
    )
    if municipio_id:
        query = query.filter(models.Alerta.municipio_id == municipio_id)
    return query.order_by(desc(models.Alerta.data)).all()


@app.get("/comparar", response_model=List[schemas.MunicipioOut], tags=["municipios"])
def comparar_municipios(
    ids: str = Query(..., description="IDs separados por vírgula, ex.: 1,2,3"),
    db: Session = Depends(get_db),
):
    try:
        municipio_ids = [int(i) for i in ids.split(",") if i.strip()]
    except ValueError:
        raise HTTPException(
            status_code=400, detail="Parâmetro 'ids' inválido. Use números separados por vírgula."
        )
    municipios = _carregar_municipios(db).filter(models.Municipio.id.in_(municipio_ids)).all()
    return [_com_prioridade(m) for m in municipios]


@app.get("/regiao-padrao-demo", response_model=schemas.MunicipioOut, tags=["municipios"])
def regiao_padrao_demo(db: Session = Depends(get_db)):
    municipio = _carregar_municipios(db).filter(models.Municipio.nome == "Recife").first()
    if not municipio:
        raise HTTPException(status_code=404, detail="Região padrão de demonstração não configurada.")
    return _com_prioridade(municipio)


@app.post("/admin/seed", tags=["status"])
def popular_dados_demonstrativos(x_seed_key: Optional[str] = Header(None), db: Session = Depends(get_db)):
    """Gatilho manual do seed de dados demonstrativos (idempotente — reaproveita
    a mesma função usada no início do container). Existe para os casos em que
    o início automático do container não consegue rodar o seed (ex.: start
    command configurado manualmente no provedor de hospedagem, sobrescrevendo
    o CMD da imagem). Só funciona se a variável de ambiente SEED_SECRET
    estiver configurada no servidor; sem ela, o endpoint fica indisponível."""
    if not SEED_SECRET:
        raise HTTPException(status_code=404, detail="Não encontrado.")
    if x_seed_key != SEED_SECRET:
        raise HTTPException(status_code=403, detail="Chave inválida.")

    ja_tinha_dados = db.query(models.Municipio).first() is not None
    rodar_seed(db)
    return {
        "executado": True,
        "ja_tinha_dados": ja_tinha_dados,
        "total_municipios_apos": db.query(models.Municipio).count(),
    }
