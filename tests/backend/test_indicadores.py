def _id_do_recife(client):
    municipios = client.get("/municipios").json()
    return next(m["id"] for m in municipios if m["nome"] == "Recife")


def test_lista_os_tres_indicadores_do_municipio(client):
    municipio_id = _id_do_recife(client)

    resposta = client.get(f"/municipios/{municipio_id}/indicadores")

    assert resposta.status_code == 200
    indicadores = resposta.json()
    assert len(indicadores) == 3
    assert "Taxa de incidência de arboviroses" in {i["nome"] for i in indicadores}


def test_valores_dos_indicadores_sao_marcados_como_demonstrativos(client):
    """CA11 — dado simulado precisa estar identificado como tal na resposta."""
    municipio_id = _id_do_recife(client)

    indicadores = client.get(f"/municipios/{municipio_id}/indicadores").json()

    assert indicadores, "esperado ao menos um indicador nos dados de seed"
    for indicador in indicadores:
        assert indicador["valores"], f"indicador {indicador['nome']} sem nenhum valor"
        assert all(v["demonstrativo"] is True for v in indicador["valores"])


def test_filtro_por_fonte(client):
    municipio_id = _id_do_recife(client)

    resposta = client.get(f"/municipios/{municipio_id}/indicadores", params={"fonte": "SINAN"})

    indicadores = resposta.json()
    assert len(indicadores) == 1
    assert indicadores[0]["fonte"]["nome"] == "SINAN"


def test_filtro_por_periodo_restringe_os_valores_retornados(client):
    municipio_id = _id_do_recife(client)

    resposta = client.get(f"/municipios/{municipio_id}/indicadores", params={"periodo": "2026-05"})

    indicadores = resposta.json()
    assert indicadores
    for indicador in indicadores:
        assert all(v["periodo"] == "2026-05" for v in indicador["valores"])


def test_municipio_inexistente_retorna_404(client):
    resposta = client.get("/municipios/999999/indicadores")

    assert resposta.status_code == 404
