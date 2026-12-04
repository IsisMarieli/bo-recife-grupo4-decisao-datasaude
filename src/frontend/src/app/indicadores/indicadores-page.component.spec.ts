import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Observable, of } from 'rxjs';

import { IndicadorService } from '../indicador.service';
import { Indicador } from '../models/indicador';
import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';
import { IndicadoresPageComponent } from './indicadores-page.component';

function criarMunicipio(id: number, nome: string, regiao: string): Municipio {
  return {
    id,
    codigo_ibge: String(2600000 + id),
    nome,
    populacao: 1000,
    quantidade_ubs: 1,
    regiao_saude: { id: 1, nome: regiao },
    prioridade: null,
  };
}

function criarIndicador(id: number, categoria: string | null): Indicador {
  return { id, nome: `Indicador ${id}`, categoria, unidade: '%', fonte: null, valores: [] };
}

describe('IndicadoresPageComponent', () => {
  let fixture: ComponentFixture<IndicadoresPageComponent>;
  let componente: IndicadoresPageComponent;
  let municipioServiceSpy: jasmine.SpyObj<MunicipioService>;
  let indicadorServiceSpy: jasmine.SpyObj<IndicadorService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const municipios = [
    criarMunicipio(1, 'Recife', 'Região Metropolitana do Recife'),
    criarMunicipio(2, 'Garanhuns', 'Agreste'),
  ];

  function configurar(idParam: string | null = null): void {
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar']);
    indicadorServiceSpy = jasmine.createSpyObj('IndicadorService', ['listarPorMunicipio', 'variacao']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    municipioServiceSpy.listar.and.returnValue(of(municipios));
    indicadorServiceSpy.listarPorMunicipio.and.returnValue(
      of([criarIndicador(1, 'epidemiologico'), criarIndicador(2, 'assistencial'), criarIndicador(3, null)]),
    );
    indicadorServiceSpy.variacao.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [IndicadoresPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MunicipioService, useValue: municipioServiceSpy },
        { provide: IndicadorService, useValue: indicadorServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(idParam ? { municipioId: idParam } : {}) } },
        },
      ],
    });

    fixture = TestBed.createComponent(IndicadoresPageComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('carrega municipios e o catalogo de indicadores do primeiro municipio', () => {
    configurar();
    expect(componente.municipios.length).toBe(2);
    expect(componente.catalogoIndicadores.length).toBe(3);
  });

  it('seleciona o municipio da rota (/indicadores/:municipioId) e preenche o campo de busca', () => {
    configurar('2');
    expect(componente.municipioSelecionado?.nome).toBe('Garanhuns');
    expect(componente.textoBusca).toBe('Garanhuns');
  });

  it('nao seleciona municipio quando a rota nao tem municipioId', () => {
    configurar();
    expect(componente.municipioSelecionado).toBeNull();
  });

  it('marca erro quando o carregamento de municipios falha', () => {
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar']);
    indicadorServiceSpy = jasmine.createSpyObj('IndicadorService', ['listarPorMunicipio', 'variacao']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    municipioServiceSpy.listar.and.returnValue(new Observable((s) => s.error('falha')));

    TestBed.configureTestingModule({
      imports: [IndicadoresPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MunicipioService, useValue: municipioServiceSpy },
        { provide: IndicadorService, useValue: indicadorServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
      ],
    });
    fixture = TestBed.createComponent(IndicadoresPageComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();

    expect(componente.erro).toBeTrue();
  });

  describe('opcoesRegiao', () => {
    it('lista regioes unicas e ordenadas', () => {
      configurar();
      expect(componente.opcoesRegiao).toEqual([
        { valor: 'Agreste', rotulo: 'Agreste' },
        { valor: 'Região Metropolitana do Recife', rotulo: 'Região Metropolitana do Recife' },
      ]);
    });
  });

  describe('resultadosBusca', () => {
    beforeEach(() => configurar());

    it('sem filtro algum, retorna todos os municipios', () => {
      expect(componente.resultadosBusca.length).toBe(2);
    });

    it('filtra por texto digitado (nome do municipio)', () => {
      componente.textoBusca = 'garan';
      expect(componente.resultadosBusca.map((m) => m.nome)).toEqual(['Garanhuns']);
    });

    it('filtra por texto digitado batendo no nome da regiao', () => {
      componente.textoBusca = 'agreste';
      expect(componente.resultadosBusca.map((m) => m.nome)).toEqual(['Garanhuns']);
    });

    it('filtra por regiao selecionada', () => {
      componente.aoMudarRegiao('Agreste');
      expect(componente.resultadosBusca.map((m) => m.nome)).toEqual(['Garanhuns']);
    });

    it('combina regiao + texto (AND, nao OR)', () => {
      componente.aoMudarRegiao('Agreste');
      componente.textoBusca = 'recife';
      expect(componente.resultadosBusca).toEqual([]);
    });
  });

  describe('categorias', () => {
    beforeEach(() => configurar());

    it('agrupa os indicadores do catalogo nas 3 categorias fixas, ignorando categoria desconhecida/nula', () => {
      const categorias = componente.categorias;
      expect(categorias.length).toBe(3);
      expect(categorias.find((c) => c.chave === 'epidemiologico')?.indicadores.length).toBe(1);
      expect(categorias.find((c) => c.chave === 'assistencial')?.indicadores.length).toBe(1);
      expect(categorias.find((c) => c.chave === 'populacional')?.indicadores.length).toBe(0);
    });

    it('filtra para mostrar so a categoria selecionada', () => {
      componente.aoMudarCategoria('epidemiologico');
      expect(componente.categorias.map((c) => c.chave)).toEqual(['epidemiologico']);
    });
  });

  describe('filtrosAtivos e limparFiltros', () => {
    beforeEach(() => configurar());

    it('e falso sem nenhum filtro', () => {
      expect(componente.filtrosAtivos).toBeFalse();
    });

    it('e verdadeiro com regiao, categoria ou texto de busca', () => {
      componente.aoMudarRegiao('Agreste');
      expect(componente.filtrosAtivos).toBeTrue();
      componente.aoMudarRegiao(null);

      componente.aoMudarCategoria('epidemiologico');
      expect(componente.filtrosAtivos).toBeTrue();
      componente.aoMudarCategoria(null);

      componente.textoBusca = 'abc';
      expect(componente.filtrosAtivos).toBeTrue();
    });

    it('limparFiltros reseta tudo e navega para /indicadores', () => {
      componente.aoMudarRegiao('Agreste');
      componente.aoMudarCategoria('epidemiologico');
      componente.textoBusca = 'abc';
      componente.municipioSelecionado = municipios[0];

      componente.limparFiltros();

      expect(componente.regiaoSelecionada).toBeNull();
      expect(componente.categoriaSelecionada).toBeNull();
      expect(componente.textoBusca).toBe('');
      expect(componente.municipioSelecionado).toBeNull();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/indicadores']);
    });
  });

  describe('busca com autocomplete', () => {
    beforeEach(() => configurar());

    it('aoDigitar atualiza o texto e abre o painel de resultados', () => {
      componente.aoDigitar('rec');
      expect(componente.textoBusca).toBe('rec');
      expect(componente.buscaAberta).toBeTrue();
    });

    it('abrirBusca abre o painel', () => {
      componente.buscaAberta = false;
      componente.abrirBusca();
      expect(componente.buscaAberta).toBeTrue();
    });

    it('fecharBusca fecha o painel apos um pequeno atraso (permite o mousedown do resultado)', (done) => {
      componente.buscaAberta = true;
      componente.fecharBusca();
      expect(componente.buscaAberta).toBeTrue();
      setTimeout(() => {
        expect(componente.buscaAberta).toBeFalse();
        done();
      }, 200);
    });

    it('selecionar define o municipio, preenche a busca e navega para /indicadores/:id', () => {
      componente.selecionar(municipios[1]);
      expect(componente.municipioSelecionado).toBe(municipios[1]);
      expect(componente.textoBusca).toBe('Garanhuns');
      expect(componente.buscaAberta).toBeFalse();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/indicadores', 2]);
    });
  });
});
