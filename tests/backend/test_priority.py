"""Testes unitários do cálculo de prioridade (app.priority).

Funções puras, sem banco de dados — cobrem CA13 (a classificação deve ser
rastreável aos indicadores/critérios que a geraram) e a regra de RNF08 de
não inventar prioridade para município sem indicador disponível.
"""
import pytest

from app.priority import NIVEL_ALTA, NIVEL_BAIXA, NIVEL_MEDIA, _classificar, calcular_classificacoes


def test_pior_indicador_vira_prioridade_alta_e_melhor_vira_baixa():
    valores = {1: {"arboviroses": 100}, 2: {"arboviroses": 50}, 3: {"arboviroses": 0}}

    resultado = calcular_classificacoes(valores, {"arboviroses": 1.0})

    assert resultado[1][0] == NIVEL_ALTA
    assert resultado[3][0] == NIVEL_BAIXA


def test_pontuacao_e_a_media_ponderada_dos_indicadores_normalizados():
    valores = {1: {"a": 0, "b": 100}, 2: {"a": 100, "b": 0}}

    resultado = calcular_classificacoes(valores, {"a": 0.6, "b": 0.4})

    assert resultado[1][1] == 40.0
    assert resultado[2][1] == 60.0


def test_municipio_sem_nenhum_indicador_ponderado_e_omitido_do_resultado():
    valores = {1: {"indicador_nao_ponderado": 10}, 2: {"arboviroses": 50}}

    resultado = calcular_classificacoes(valores, {"arboviroses": 1.0})

    assert 1 not in resultado
    assert 2 in resultado


def test_todos_os_municipios_com_valor_igual_recebem_pontuacao_media():
    valores = {1: {"a": 42}, 2: {"a": 42}}

    resultado = calcular_classificacoes(valores, {"a": 1.0})

    assert resultado[1][1] == 50.0
    assert resultado[1][0] == NIVEL_MEDIA


def test_dicionario_vazio_nao_gera_classificacao_inventada():
    assert calcular_classificacoes({}, {"arboviroses": 1.0}) == {}


@pytest.mark.parametrize(
    ("pontuacao", "nivel_esperado"),
    [
        (0, NIVEL_BAIXA),
        (32.9, NIVEL_BAIXA),
        (33, NIVEL_MEDIA),
        (65.9, NIVEL_MEDIA),
        (66, NIVEL_ALTA),
        (100, NIVEL_ALTA),
    ],
)
def test_limites_de_classificacao(pontuacao, nivel_esperado):
    assert _classificar(pontuacao) == nivel_esperado
