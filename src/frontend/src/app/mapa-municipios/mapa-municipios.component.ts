import { HttpClient } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { forkJoin } from 'rxjs';

import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';
import { COR_SEM_DADOS, corPrioridade, rotuloPrioridade } from '../prioridade';

interface FeatureMunicipioIbge {
  type: string;
  properties: { codarea: string };
  geometry: GeoJSON.Geometry;
}

interface MalhaMunicipiosIbge {
  type: string;
  features: FeatureMunicipioIbge[];
}

// Fernando de Noronha é parte de PE, mas fica ~350 km da costa — incluí-lo no
// cálculo de enquadramento força um zoom bem mais afastado do que o útil para
// visualizar os municípios do continente. Ele continua sendo desenhado no
// mapa normalmente, só não entra na conta do enquadramento inicial.
const CODIGO_FERNANDO_DE_NORONHA = '2605459';

const COR_REGIAO_ATIVA = '#087d69';

/** Mapa interativo (Leaflet) dos municípios de PE, reaproveitado pela tela
 * Mapa de Necessidades (tamanho cheio) e pelo cartão de mapa da Visão Geral
 * (tamanho compacto). */
@Component({
  selector: 'app-mapa-municipios',
  standalone: true,
  template: `<div #mapa class="mapa-municipios"></div>`,
  styles: [
    `
      :host,
      .mapa-municipios {
        display: block;
        width: 100%;
        height: 100%;
      }

      :host ::ng-deep .leaflet-container {
        background: #f3f6f4;
      }

      :host ::ng-deep .leaflet-interactive:focus {
        outline: none;
      }
    `,
  ],
})
export class MapaMunicipiosComponent implements OnInit, AfterViewInit, OnChanges {
  @ViewChild('mapa') private mapaRef!: ElementRef<HTMLDivElement>;
  @Input() regiaoFiltro: string | null = null;
  @Input() nivelFiltro: string | null = null;
  @Input() ocultarSemDados = false;
  @Output() carregado = new EventEmitter<void>();
  @Output() falhou = new EventEmitter<void>();

  private mapa?: L.Map;
  private malha?: MalhaMunicipiosIbge;
  private viewPronta = false;
  private erro = false;
  private porCodigoIbge?: Map<string, Municipio>;
  private camadaMunicipios?: L.GeoJSON;

  constructor(
    private readonly municipioService: MunicipioService,
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    forkJoin({
      municipios: this.municipioService.listar(),
      malha: this.http.get<MalhaMunicipiosIbge>('/pe-municipios.geojson'),
    }).subscribe({
      next: ({ municipios, malha }) => {
        this.malha = malha;
        this.tentarDesenharMapa(municipios);
        this.carregado.emit();
      },
      error: () => {
        this.erro = true;
        this.falhou.emit();
      },
    });
  }

  ngAfterViewInit(): void {
    this.viewPronta = true;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.camadaMunicipios) {
      return;
    }

    const mudouRegiao = changes['regiaoFiltro'] && !changes['regiaoFiltro'].firstChange;
    const mudouNivel = changes['nivelFiltro'] && !changes['nivelFiltro'].firstChange;
    const mudouCamada = changes['ocultarSemDados'] && !changes['ocultarSemDados'].firstChange;

    if (mudouRegiao || mudouNivel || mudouCamada) {
      this.camadaMunicipios.setStyle((feature) => this.estiloFeature(feature));
    }
    if (mudouRegiao) {
      this.enquadrarSelecao();
    }
  }

  private tentarDesenharMapa(municipios: Municipio[]): void {
    if (!this.viewPronta || !this.malha || this.erro) {
      // a view do Angular ainda não está pronta no primeiro tick; tenta de novo
      // no próximo frame, já que ngAfterViewInit roda logo em seguida.
      setTimeout(() => this.tentarDesenharMapa(municipios), 0);
      return;
    }

    this.mapa = L.map(this.mapaRef.nativeElement, {
      scrollWheelZoom: true,
      zoomSnap: 0.25,
      zoomControl: false,
      minZoom: 6,
      maxZoom: 11,
      attributionControl: false,
      crs: L.CRS.EPSG3857,
    });
    L.control.zoom({ position: 'topright' }).addTo(this.mapa);
    L.control.attribution({ prefix: false, position: 'bottomright' }).addAttribution('Malha: IBGE').addTo(this.mapa);

    this.porCodigoIbge = new Map(municipios.map((m) => [m.codigo_ibge, m]));

    this.camadaMunicipios = L.geoJSON(this.malha as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => this.estiloFeature(feature),
      onEachFeature: (feature: GeoJSON.Feature, layer: L.Layer) => {
        const municipio = this.porCodigoIbge?.get(feature?.properties?.['codarea']);
        const path = layer as L.Path;

        if (municipio) {
          layer.bindTooltip(
            `<strong>${municipio.nome}</strong><br>Prioridade: ${rotuloPrioridade(municipio.prioridade?.nivel)}`,
          );
          layer.on('click', () => this.router.navigate(['/indicadores', municipio.id]));
          layer.on('mouseover', () => path.setStyle({ fillOpacity: 1, weight: 2 }));
          layer.on('mouseout', () => path.setStyle(this.estiloFeature(feature)));
        } else {
          layer.bindTooltip('Sem dados disponíveis para este município.');
        }
      },
    }).addTo(this.mapa);

    this.enquadrarSelecao();

    // o card pode ainda estar com altura 0 no primeiro layout; garante o
    // tamanho correto assim que o container estabiliza.
    setTimeout(() => this.mapa?.invalidateSize(), 50);
  }

  /** Reenquadra o mapa na região de saúde ativa (a "região atual" do
   * usuário), ou no estado inteiro quando nenhum filtro está selecionado —
   * garante que a seleção feita no filtro acima do mapa sempre corresponda
   * ao que está visível e em destaque, sem depender de foco de navegador. */
  private enquadrarSelecao(): void {
    if (!this.mapa || !this.malha) {
      return;
    }

    if (!this.regiaoFiltro) {
      const continente: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: this.malha.features.filter(
          (f) => f.properties.codarea !== CODIGO_FERNANDO_DE_NORONHA,
        ) as unknown as GeoJSON.Feature[],
      };
      this.mapa.fitBounds(L.geoJSON(continente).getBounds(), { padding: [12, 12] });
      return;
    }

    const daRegiao: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: this.malha.features.filter(
        (f) => this.porCodigoIbge?.get(f.properties.codarea)?.regiao_saude?.nome === this.regiaoFiltro,
      ) as unknown as GeoJSON.Feature[],
    };

    if (daRegiao.features.length > 0) {
      this.mapa.fitBounds(L.geoJSON(daRegiao).getBounds(), { padding: [24, 24] });
    }
  }

  /** Monta o estilo completo de uma feature a partir do estado atual dos
   * filtros (nunca de um estilo anterior). `Path.setStyle()` do Leaflet faz
   * *merge* raso com o estilo já aplicado — por isso `stroke`/`fill` precisam
   * ser passados explicitamente em toda chamada (inclusive quando visíveis),
   * senão um `false` aplicado ao ocultar fica "preso" para sempre no layer. */
  private estiloFeature(feature?: GeoJSON.Feature): L.PathOptions {
    const municipio = this.porCodigoIbge?.get(feature?.properties?.['codarea']);
    const semDadosReal = !municipio;
    const oculto = this.ocultarSemDados && semDadosReal;

    const naRegiaoAtiva = !!this.regiaoFiltro && municipio?.regiao_saude?.nome === this.regiaoFiltro;
    const foraDaRegiao = !!this.regiaoFiltro && !naRegiaoAtiva;
    const foraDoNivel = !!this.nivelFiltro && municipio?.prioridade?.nivel !== this.nivelFiltro;
    const comDados = !semDadosReal && !foraDaRegiao && !foraDoNivel;

    return {
      stroke: !oculto,
      fill: !oculto,
      color: naRegiaoAtiva ? COR_REGIAO_ATIVA : '#ffffff',
      weight: naRegiaoAtiva ? 2.5 : comDados ? 1 : 0.5,
      fillColor: comDados ? corPrioridade(municipio?.prioridade?.nivel) : COR_SEM_DADOS,
      fillOpacity: comDados ? 0.8 : 0.3,
    };
  }
}
