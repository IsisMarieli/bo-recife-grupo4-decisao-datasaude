import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { IndicadoresComponent } from './indicadores.component';
import { OpcaoDropdown, DropdownComponent } from '../dropdown/dropdown.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { IndicadorService } from '../indicador.service';
import { Indicador } from '../models/indicador';
import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';

interface CategoriaIndicadores {
  chave: string;
  titulo: string;
  indicadores: Indicador[];
}

@Component({
  selector: 'app-indicadores-page',
  standalone: true,
  imports: [CommonModule, IndicadoresComponent, EmptyStateComponent, DropdownComponent],
  templateUrl: './indicadores-page.component.html',
  styleUrl: './indicadores-page.component.css',
})
export class IndicadoresPageComponent implements OnInit {
  municipios: Municipio[] = [];
  municipioSelecionado: Municipio | null = null;
  catalogoIndicadores: Indicador[] = [];
  erro = false;

  textoBusca = '';
  buscaAberta = false;
  regiaoSelecionada: string | null = null;
  categoriaSelecionada: string | null = null;

  readonly opcoesCategoria: OpcaoDropdown[] = [
    { valor: 'epidemiologico', rotulo: 'Epidemiológicos (SINAN)' },
    { valor: 'assistencial', rotulo: 'Assistenciais (SIH/SUS)' },
    { valor: 'populacional', rotulo: 'Populacionais e de Capacidade (e-SUS APS)' },
  ];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly municipioService: MunicipioService,
    private readonly indicadorService: IndicadorService,
  ) {}

  ngOnInit(): void {
    this.municipioService.listar().subscribe({
      next: (municipios) => {
        this.municipios = municipios;

        const idParam = this.route.snapshot.paramMap.get('municipioId');
        if (idParam) {
          this.municipioSelecionado = municipios.find((m) => m.id === Number(idParam)) ?? null;
          if (this.municipioSelecionado) {
            this.textoBusca = this.municipioSelecionado.nome;
          }
        }

        if (municipios.length > 0) {
          this.indicadorService.listarPorMunicipio(municipios[0].id).subscribe({
            next: (indicadores) => {
              this.catalogoIndicadores = indicadores;
            },
          });
        }
      },
      error: () => {
        this.erro = true;
      },
    });
  }

  get opcoesRegiao(): OpcaoDropdown[] {
    const nomes = new Set<string>();
    for (const municipio of this.municipios) {
      if (municipio.regiao_saude?.nome) {
        nomes.add(municipio.regiao_saude.nome);
      }
    }
    return Array.from(nomes)
      .sort((a, b) => a.localeCompare(b))
      .map((nome) => ({ valor: nome, rotulo: nome }));
  }

  get resultadosBusca(): Municipio[] {
    const termo = this.textoBusca.trim().toLowerCase();
    return this.municipios.filter((municipio) => {
      const bateRegiao = !this.regiaoSelecionada || municipio.regiao_saude?.nome === this.regiaoSelecionada;
      const bateTermo =
        !termo ||
        municipio.nome.toLowerCase().includes(termo) ||
        (municipio.regiao_saude?.nome?.toLowerCase().includes(termo) ?? false);
      return bateRegiao && bateTermo;
    });
  }

  get categorias(): CategoriaIndicadores[] {
    const grupos: Record<string, CategoriaIndicadores> = {
      epidemiologico: { chave: 'epidemiologico', titulo: 'Indicadores Epidemiológicos (SINAN)', indicadores: [] },
      assistencial: { chave: 'assistencial', titulo: 'Indicadores Assistenciais (SIH/SUS)', indicadores: [] },
      populacional: {
        chave: 'populacional',
        titulo: 'Indicadores Populacionais e de Capacidade (e-SUS APS)',
        indicadores: [],
      },
    };

    for (const indicador of this.catalogoIndicadores) {
      const grupo = indicador.categoria ? grupos[indicador.categoria] : undefined;
      grupo?.indicadores.push(indicador);
    }

    const todas = Object.values(grupos);
    return this.categoriaSelecionada ? todas.filter((g) => g.chave === this.categoriaSelecionada) : todas;
  }

  aoMudarRegiao(valor: string | null): void {
    this.regiaoSelecionada = valor;
  }

  aoMudarCategoria(valor: string | null): void {
    this.categoriaSelecionada = valor;
  }

  get filtrosAtivos(): boolean {
    return !!this.regiaoSelecionada || !!this.categoriaSelecionada || !!this.textoBusca;
  }

  limparFiltros(): void {
    this.regiaoSelecionada = null;
    this.categoriaSelecionada = null;
    this.textoBusca = '';
    this.municipioSelecionado = null;
    this.router.navigate(['/indicadores']);
  }

  aoDigitar(valor: string): void {
    this.textoBusca = valor;
    this.buscaAberta = true;
  }

  abrirBusca(): void {
    this.buscaAberta = true;
  }

  fecharBusca(): void {
    setTimeout(() => (this.buscaAberta = false), 150);
  }

  selecionar(municipio: Municipio): void {
    this.municipioSelecionado = municipio;
    this.textoBusca = municipio.nome;
    this.buscaAberta = false;
    this.router.navigate(['/indicadores', municipio.id]);
  }
}
