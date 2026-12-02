import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

import { OpcaoDropdown, DropdownComponent } from '../dropdown/dropdown.component';
import { MapaMunicipiosComponent } from '../mapa-municipios/mapa-municipios.component';
import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';

@Component({
  selector: 'app-mapa-de-necessidades',
  standalone: true,
  imports: [CommonModule, MapaMunicipiosComponent, DropdownComponent],
  templateUrl: './mapa-de-necessidades.component.html',
  styleUrl: './mapa-de-necessidades.component.css',
})
export class MapaDeNecessidadesComponent implements OnInit {
  municipios: Municipio[] = [];
  erro = false;
  regiaoSelecionada: string | null = null;
  nivelSelecionado: string | null = null;
  ocultarSemDados = false;

  readonly opcoesNivel: OpcaoDropdown[] = [
    { valor: 'alta', rotulo: 'Alta' },
    { valor: 'media', rotulo: 'Média' },
    { valor: 'baixa', rotulo: 'Baixa' },
  ];

  readonly opcoesCamada: OpcaoDropdown<boolean>[] = [
    { valor: false, rotulo: 'Mostrar todos os municípios' },
    { valor: true, rotulo: 'Ocultar municípios sem dados' },
  ];

  constructor(private readonly municipioService: MunicipioService) {}

  ngOnInit(): void {
    this.municipioService.listar().subscribe({
      next: (municipios) => {
        this.municipios = municipios;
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

  aoMudarRegiao(valor: string | null): void {
    this.regiaoSelecionada = valor;
  }

  aoMudarNivel(valor: string | null): void {
    this.nivelSelecionado = valor;
  }

  aoMudarCamada(valor: boolean | null): void {
    this.ocultarSemDados = valor ?? false;
  }

  get filtrosAtivos(): boolean {
    return !!this.regiaoSelecionada || !!this.nivelSelecionado || this.ocultarSemDados;
  }

  limparFiltros(): void {
    this.regiaoSelecionada = null;
    this.nivelSelecionado = null;
    this.ocultarSemDados = false;
  }
}
