def test_variacao_geral_cobre_os_tres_indicadores(client):
    resposta = client.get("/indicadores/variacao")

    assert resposta.status_code == 200
    variacoes = resposta.json()
    assert len(variacoes) == 3


def test_variacao_filtrada_por_municipio(client):
    municipio_id = client.get("/municipios").json()[0]["id"]

    resposta = client.get("/indicadores/variacao", params={"municipio_id": municipio_id})

    assert resposta.status_code == 200
    assert len(resposta.json()) == 3


def test_parametro_meses_fora_do_intervalo_permitido_retorna_422(client):
    resposta = client.get("/indicadores/variacao", params={"meses": 7})

    assert resposta.status_code == 422
