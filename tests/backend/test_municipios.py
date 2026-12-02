def test_lista_municipios_contem_os_semeados(client):
    resposta = client.get("/municipios")

    assert resposta.status_code == 200
    municipios = resposta.json()
    assert len(municipios) == 7
    assert "Recife" in {m["nome"] for m in municipios}


def test_municipio_tem_regiao_de_saude_e_prioridade_calculada(client):
    municipios = client.get("/municipios").json()
    recife = next(m for m in municipios if m["nome"] == "Recife")

    assert recife["regiao_saude"]["nome"] == "Região Metropolitana do Recife"
    assert recife["prioridade"]["nivel"] in {"alta", "media", "baixa"}


def test_obter_municipio_existente(client):
    primeiro_id = client.get("/municipios").json()[0]["id"]

    resposta = client.get(f"/municipios/{primeiro_id}")

    assert resposta.status_code == 200
    assert resposta.json()["id"] == primeiro_id


def test_municipio_inexistente_retorna_404_em_vez_de_inventar_dado(client):
    resposta = client.get("/municipios/999999")

    assert resposta.status_code == 404
