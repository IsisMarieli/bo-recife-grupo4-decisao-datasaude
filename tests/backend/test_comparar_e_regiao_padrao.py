def test_comparar_municipios_pelos_ids(client):
    municipios = client.get("/municipios").json()
    dois_ids = ",".join(str(m["id"]) for m in municipios[:2])

    resposta = client.get("/comparar", params={"ids": dois_ids})

    assert resposta.status_code == 200
    assert len(resposta.json()) == 2


def test_comparar_com_ids_invalidos_retorna_400(client):
    resposta = client.get("/comparar", params={"ids": "abc"})

    assert resposta.status_code == 400


def test_regiao_padrao_demo_retorna_recife(client):
    resposta = client.get("/regiao-padrao-demo")

    assert resposta.status_code == 200
    assert resposta.json()["nome"] == "Recife"
