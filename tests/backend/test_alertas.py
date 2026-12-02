def test_lista_alertas_com_gravidade_valida(client):
    resposta = client.get("/alertas")

    assert resposta.status_code == 200
    alertas = resposta.json()
    assert isinstance(alertas, list)
    for alerta in alertas:
        assert alerta["gravidade"] in {"alta", "media", "baixa"}
        assert alerta["indicador"] is not None


def test_filtro_de_alertas_por_municipio(client):
    todos = client.get("/alertas").json()
    assert todos, "esperado ao menos um alerta nos dados de seed (municípios acima do limiar)"
    municipio_id = todos[0]["municipio_id"]

    filtrados = client.get("/alertas", params={"municipio_id": municipio_id}).json()

    assert filtrados
    assert all(a["municipio_id"] == municipio_id for a in filtrados)


def test_municipio_sem_alerta_retorna_lista_vazia_em_vez_de_erro(client):
    municipios = client.get("/municipios").json()
    com_alerta = {a["municipio_id"] for a in client.get("/alertas").json()}
    sem_alerta = next((m for m in municipios if m["id"] not in com_alerta), None)
    if sem_alerta is None:
        return  # todos os municípios do seed têm alerta nesta janela; nada a validar aqui

    resposta = client.get("/alertas", params={"municipio_id": sem_alerta["id"]})

    assert resposta.status_code == 200
    assert resposta.json() == []
