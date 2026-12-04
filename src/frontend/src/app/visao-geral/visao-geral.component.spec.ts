import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AlertaService } from '../alerta.service';
import { IndicadorService } from '../indicador.service';
import { Alerta } from '../models/alerta';
import { Municipio } from '../models/municipio';
import { VariacaoIndicador } from '../models/variacao-indicador';
import { MunicipioService } from '../municipio.service';
import { VisaoGeralComponent } from './visao-geral.component';

function criarMunicipio(id: number, nome: string, nivel: 'baixa' | 'media' | 'alta' | null, populacao: number): Municipio {
  return {
    id,
    codigo_ibge: String(2600000 + id),
    nome,
    populacao,
    quantidade_ubs: 5,
    regiao_saude: { id: 1, nome: 'Região Metropolitana do Recife' },
    prioridade: nivel ? { periodo: '2026-10', nivel, pontuacao: 50 } : null,
  };
}

function criarAlerta(id: number, municipioId: number, gravidade: 'baixa' | 'media' | 'alta'): Alerta {
  return {
    id,
    municipio_id: municipioId,
    tipo: 'limiar',
    gravidade,
    valor: 90,
    data: '2026-10-01',
    descricao: 'desc',
    indicador: { nome: 'Ocupação de leitos', nome_curto: 'Ocupação', unidade: '%', fonte: null },
  };
}

function criarVariacao(id: number, nome: string, valor: number, variacao: number): VariacaoIndicador {
  return {
    indicador_id: id,
    nome,
    nome_curto: nome,
    unidade: '%',
    periodo_atual: '2026-10',
    valor_medio_atual: valor,
    variacao_percentual: variacao,
  };
}

describe('VisaoGeralComponent', () => {
  let fixture: ComponentFixture<VisaoGeralComponent>;
  let componente: VisaoGeralComponent;
  let municipioServiceSpy: jasmine.SpyObj<MunicipioService>;
  let alertaServiceSpy: jasmine.SpyObj<AlertaService>;
  let indicadorServiceSpy: jasmine.SpyObj<IndicadorService>;

  const municipios = [
    criarMunicipio(1, 'Recife', 'alta', 1_500_000),
    criarMunicipio(2, 'Olinda', 'media', 400_000),
    criarMunicipio(3, 'Paulista', null, 300_000),
  ];

  beforeEach(() => {
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar', 'obter', 'regiaoPadrao']);
    alertaServiceSpy = jasmine.createSpyObj('AlertaService', ['listar']);
    indicadorServiceSpy = jasmine.createSpyObj('IndicadorService', ['variacao']);

    municipioServiceSpy.listar.and.returnValue(of(municipios));
    municipioServiceSpy.regiaoPadrao.and.returnValue(of(municipios[0]));
    municipioServiceSpy.obter.and.returnValue(of(municipios[1]));
    alertaServiceSpy.listar.and.returnValue(of([criarAlerta(1, 1, 'alta'), criarAlerta(2, 2, 'media')]));
    indicadorServiceSpy.variacao.and.returnValue(
      of([criarVariacao(1, 'Arboviroses', 264.2, -8.9), criarVariacao(2, 'Ocupação de leitos', 93.9, 2.8)]),
    );

    TestBed.configureTestingModule({
      imports: [VisaoGeralComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MunicipioService, useValue: municipioServiceSpy },
        { provide: AlertaService, useValue: alertaServiceSpy },
        { provide: IndicadorService, useValue: indicadorServiceSpy },
      ],
    });

    fixture = TestBed.createComponent(VisaoGeralComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('carrega municipios, alertas e variacoes no ngOnInit', () => {
    expect(componente.municipios.length).toBe(3);
    expect(componente.alertas.length).toBe(2);
    expect(componente.variacoes.length).toBe(2);
    expect(componente.carregando).toBeFalse();
  });

  describe('totais derivados de municipiosFiltrados', () => {
    it('sem territorio selecionado, considera todos os municipios', () => {
      expect(componente.totalMunicipios).toBe(3);
      expect(componente.totalPrioridadeAlta).toBe(1);
      expect(componente.populacaoTotal).toBe(1_500_000 + 400_000 + 300_000);
    });

    it('com territorio selecionado, restringe aos dados daquele municipio', () => {
      componente.territorioSelecionado = 2;
      expect(componente.totalMunicipios).toBe(1);
      expect(componente.totalPrioridadeAlta).toBe(0);
      expect(componente.populacaoTotal).toBe(400_000);
    });
  });

  it('opcoesTerritorio mapeia id/nome de cada municipio', () => {
    expect(componente.opcoesTerritorio).toEqual([
      { valor: 1, rotulo: 'Recife' },
      { valor: 2, rotulo: 'Olinda' },
      { valor: 3, rotulo: 'Paulista' },
    ]);
  });

  describe('filtrosAtivos', () => {
    it('e falso no estado padrao (sem territorio, periodo = 6 meses)', () => {
      expect(componente.filtrosAtivos).toBeFalse();
    });

    it('e verdadeiro quando ha territorio selecionado', () => {
      componente.territorioSelecionado = 1;
      expect(componente.filtrosAtivos).toBeTrue();
    });

    it('e verdadeiro quando o periodo difere do padrao', () => {
      componente.periodoSelecionado = 3;
      expect(componente.filtrosAtivos).toBeTrue();
    });
  });

  it('competencia formata o periodo_atual da primeira variacao (mes/ano por extenso)', () => {
    expect(componente.competencia).toBe('Competência: Outubro de 2026');
  });

  it('competencia fica vazia quando nao ha variacoes', () => {
    componente.variacoes = [];
    expect(componente.competencia).toBe('');
  });

  describe('alertaDestaque', () => {
    it('prefere um alerta de gravidade alta', () => {
      expect(componente.alertaDestaque?.gravidade).toBe('alta');
    });

    it('cai para o primeiro alerta quando nao ha nenhum de gravidade alta', () => {
      componente.alertas = [criarAlerta(9, 2, 'media'), criarAlerta(10, 1, 'baixa')];
      expect(componente.alertaDestaque?.id).toBe(9);
    });

    it('e nulo quando nao ha alertas', () => {
      componente.alertas = [];
      expect(componente.alertaDestaque).toBeNull();
    });
  });

  it('municipioDoAlerta busca o municipio pelo id', () => {
    expect(componente.municipioDoAlerta(2)?.nome).toBe('Olinda');
    expect(componente.municipioDoAlerta(999)).toBeUndefined();
  });

  it('numero() formata o indice em 2 digitos, comecando em 1', () => {
    expect(componente.numero(0)).toBe('01');
    expect(componente.numero(9)).toBe('10');
  });

  it('formatarNumero formata em pt-BR e usa travessao para valor ausente', () => {
    expect(componente.formatarNumero(1500000)).toBe('1.500.000');
    expect(componente.formatarNumero(null)).toBe('—');
    expect(componente.formatarNumero(undefined)).toBe('—');
  });

  it('larguraBarra usa o valor absoluto x10, limitado a 100', () => {
    expect(componente.larguraBarra(-8.9)).toBeCloseTo(89, 5);
    expect(componente.larguraBarra(2.8)).toBeCloseTo(28, 5);
    expect(componente.larguraBarra(-50)).toBe(100);
  });

  describe('filtros e recarregamento', () => {
    it('aoMudarTerritorio atualiza o estado e recarrega os dados filtrados', () => {
      indicadorServiceSpy.variacao.calls.reset();
      componente.aoMudarTerritorio(2);
      expect(componente.territorioSelecionado).toBe(2);
      expect(indicadorServiceSpy.variacao).toHaveBeenCalledWith({ municipioId: 2, meses: 6 });
    });

    it('aoMudarPeriodo atualiza o periodo (ou volta ao padrao se nulo) e recarrega', () => {
      componente.aoMudarPeriodo(3);
      expect(componente.periodoSelecionado).toBe(3);

      componente.aoMudarPeriodo(null);
      expect(componente.periodoSelecionado).toBe(6);
    });

    it('limparFiltros reseta territorio e periodo', () => {
      componente.territorioSelecionado = 2;
      componente.periodoSelecionado = 3;

      componente.limparFiltros();

      expect(componente.territorioSelecionado).toBeNull();
      expect(componente.periodoSelecionado).toBe(6);
      expect(componente.filtrosAtivos).toBeFalse();
    });
  });

  describe('exportacao do relatorio mensal', () => {
    it('abrirEscolhaFormato / fecharEscolhaFormato alternam o modal', () => {
      componente.abrirEscolhaFormato();
      expect(componente.escolhaFormatoAberta).toBeTrue();
      componente.fecharEscolhaFormato();
      expect(componente.escolhaFormatoAberta).toBeFalse();
    });

    it('baixarCsv gera um arquivo .csv com os indicadores e alertas reais, e fecha o modal', async () => {
      spyOn(HTMLAnchorElement.prototype, 'click');
      let blobCapturado: Blob | null = null;
      let nomeArquivoGerado = '';
      spyOn(URL, 'createObjectURL').and.callFake((blob: Blob) => {
        blobCapturado = blob;
        return 'blob:fake-url';
      });
      spyOn(URL, 'revokeObjectURL');
      spyOnProperty(HTMLAnchorElement.prototype, 'download', 'set').and.callFake(function (
        this: HTMLAnchorElement,
        valor: string,
      ) {
        nomeArquivoGerado = valor;
      });

      componente.escolhaFormatoAberta = true;
      componente.baixarCsv();

      const conteudo = await blobCapturado!.text();
      expect(conteudo).toContain('Arboviroses;264.2;-8.9%');
      expect(conteudo).toContain('Ocupação de leitos;93.9;+2.8%');
      expect(conteudo).toContain('Recife;Ocupação;Alta');
      expect(conteudo).toContain('Os valores exibidos são demonstrativos');
      expect(nomeArquivoGerado).toBe('relatorio-mensal-2026-10.csv');
      expect(componente.escolhaFormatoAberta).toBeFalse();
    });

    // gerarRelatorioPdf e um export ES nomeado (nao substituivel por spyOn) e
    // carrega o jsPDF via import dinamico — por isso roda a geracao de
    // verdade aqui (mesma lib usada em producao). O jsPDF dispara o download
    // via dispatchEvent(MouseEvent) dentro de um setTimeout proprio, fora da
    // promise retornada por doc.save() — ou seja, o try/catch de baixarPdf()
    // so cobre falha no import dinamico do jsPDF (ex.: chunk lazy falhando
    // por rede), algo que não da pra forçar de forma realista neste ambiente
    // de teste (o chunk ja está empacotado localmente). O tratamento de erro
    // em si foi validado manualmente; aqui cobrimos o caminho feliz.
    it('baixarPdf gera o PDF de verdade e fecha o modal', async () => {
      spyOn(HTMLAnchorElement.prototype, 'click');

      componente.escolhaFormatoAberta = true;
      await componente.baixarPdf();

      expect(componente.escolhaFormatoAberta).toBeFalse();
    });
  });
});
