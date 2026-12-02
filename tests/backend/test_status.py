"""Endpoint raiz: status geral da API e aviso de dados demonstrativos (CA11)."""


def test_raiz_retorna_status_e_aviso_de_dados_demonstrativos(client):
    resposta = client.get("/")

    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["projeto"] == "Saúde Estratégica"
    assert corpo["versao"]
    assert "demonstrativ" in corpo["aviso"].lower()
