import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';
import { MapaDeNecessidadesComponent } from './mapa-de-necessidades.component';

function criarMunicipio(id: number, regiao: string | null): Municipio {
  return {
    id,
    codigo_ibge: String(2600000 + id),
    nome: `Município ${id}`,
    populacao: 1000,
    quantidade_ubs: 1,
    regiao_saude: regiao ? { id: 1, nome: regiao } : null,
    prioridade: null,
  };
}

describe('MapaDeNecessidadesComponent', () => {
  let fixture: ComponentFixture<MapaDeNecessidadesComponent>;
  let componente: MapaDeNecessidadesComponent;
  let municipioServiceSpy: jasmine.SpyObj<MunicipioService>;

  function configurar(municipios: Municipio[]): void {
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar']);
    municipioServiceSpy.listar.and.returnValue(of(municipios));

    TestBed.configureTestingModule({
      imports: [MapaDeNecessidadesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MunicipioService, useValue: municipioServiceSpy },
      ],
    });

    fixture = TestBed.createComponent(MapaDeNecessidadesComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('carrega os municipios no ngOnInit', () => {
    configurar([criarMunicipio(1, 'Agreste')]);
    expect(componente.municipios.length).toBe(1);
    expect(componente.erro).toBeFalse();
  });

  it('marca erro quando o carregamento falha', () => {
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar']);
    municipioServiceSpy.listar.and.returnValue(new Observable((s) => s.error('falha')));
    TestBed.configureTestingModule({
      imports: [MapaDeNecessidadesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MunicipioService, useValue: municipioServiceSpy },
      ],
    });
    fixture = TestBed.createComponent(MapaDeNecessidadesComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();

    expect(componente.erro).toBeTrue();
  });

  it('opcoesRegiao lista nomes de regiao unicos e ordenados alfabeticamente, ignorando municipio sem regiao', () => {
    configurar([criarMunicipio(1, 'Sertão'), criarMunicipio(2, 'Agreste'), criarMunicipio(3, 'Agreste'), criarMunicipio(4, null)]);
    expect(componente.opcoesRegiao).toEqual([
      { valor: 'Agreste', rotulo: 'Agreste' },
      { valor: 'Sertão', rotulo: 'Sertão' },
    ]);
  });

  describe('filtros', () => {
    beforeEach(() => configurar([criarMunicipio(1, 'Agreste')]));

    it('comeca sem nenhum filtro ativo', () => {
      expect(componente.filtrosAtivos).toBeFalse();
    });

    it('aoMudarRegiao / aoMudarNivel ativam filtrosAtivos', () => {
      componente.aoMudarRegiao('Agreste');
      expect(componente.filtrosAtivos).toBeTrue();
      componente.limparFiltros();

      componente.aoMudarNivel('alta');
      expect(componente.filtrosAtivos).toBeTrue();
    });

    it('aoMudarCamada(true) ativa filtrosAtivos; null volta para false (nao oculta)', () => {
      componente.aoMudarCamada(true);
      expect(componente.ocultarSemDados).toBeTrue();
      expect(componente.filtrosAtivos).toBeTrue();

      componente.aoMudarCamada(null);
      expect(componente.ocultarSemDados).toBeFalse();
    });

    it('limparFiltros reseta regiao, nivel e camada', () => {
      componente.aoMudarRegiao('Agreste');
      componente.aoMudarNivel('alta');
      componente.aoMudarCamada(true);

      componente.limparFiltros();

      expect(componente.regiaoSelecionada).toBeNull();
      expect(componente.nivelSelecionado).toBeNull();
      expect(componente.ocultarSemDados).toBeFalse();
      expect(componente.filtrosAtivos).toBeFalse();
    });
  });
});
