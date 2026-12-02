import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AlertaService } from '../alerta.service';
import { OpcaoDropdown, DropdownComponent } from '../dropdown/dropdown.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { IndicadorService } from '../indicador.service';
import { MapaMunicipiosComponent } from '../mapa-municipios/mapa-municipios.component';
import { ModalComponent } from '../modal/modal.component';
import { Alerta } from '../models/alerta';
import { Municipio } from '../models/municipio';
import { VariacaoIndicador } from '../models/variacao-indicador';
import { MunicipioService } from '../municipio.service';
import { corPrioridade, rotuloPrioridade } from '../prioridade';
import { gerarRelatorioPdf } from '../relatorio-pdf';
import { ToastService } from '../toast/toast.service';

const PERIODO_PADRAO_MESES = 6;

@Component({
  selector: 'app-visao-geral',
  standalone: true,
  imports: [CommonModule, RouterLink, MapaMunicipiosComponent, EmptyStateComponent, DropdownComponent, ModalComponent],
  templateUrl: './visao-geral.component.html',
  styleUrl: './visao-geral.component.css',
})
export class VisaoGeralComponent implements OnInit {
  municipios: Municipio[] = [];
  alertas: Alerta[] = [];
  municipioFoco: Municipio | null = null;
  variacoes: VariacaoIndicador[] = [];
  carregando = true;
  erro = false;

  territorioSelecionado: number | null = null;
  periodoSelecionado = PERIODO_PADRAO_MESES;

  readonly corPrioridade = corPrioridade;
  readonly rotuloPrioridade = rotuloPrioridade;

  constructor(
    private readonly municipioService: MunicipioService,
    private readonly alertaService: AlertaService,
    private readonly indicadorService: IndicadorService,
    private readonly toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.municipioService.listar().subscribe({
      next: (municipios) => {
        this.municipios = municipios;
        this.carregarFiltrados();
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      },
    });
  }

  private carregarFiltrados(): void {
    this.carregando = true;
    this.erro = false;

    const municipioFoco$ = this.territorioSelecionado
      ? this.municipioService.obter(this.territorioSelecionado)
      : this.municipioService.regiaoPadrao();

    forkJoin({
      alertas: this.alertaService.listar(this.territorioSelecionado),
      municipioFoco: municipioFoco$,
      variacoes: this.indicadorService.variacao({
        municipioId: this.territorioSelecionado,
        meses: this.periodoSelecionado,
      }),
    }).subscribe({
      next: ({ alertas, municipioFoco, variacoes }) => {
        this.alertas = alertas;
        this.municipioFoco = municipioFoco;
        this.variacoes = variacoes;
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      },
    });
  }

  get municipiosFiltrados(): Municipio[] {
    return this.territorioSelecionado
      ? this.municipios.filter((m) => m.id === this.territorioSelecionado)
      : this.municipios;
  }

  get totalMunicipios(): number {
    return this.municipiosFiltrados.length;
  }

  get totalPrioridadeAlta(): number {
    return this.municipiosFiltrados.filter((m) => m.prioridade?.nivel === 'alta').length;
  }

  get populacaoTotal(): number {
    return this.municipiosFiltrados.reduce((soma, m) => soma + (m.populacao ?? 0), 0);
  }

  get opcoesTerritorio(): OpcaoDropdown<number>[] {
    return this.municipios.map((m) => ({ valor: m.id, rotulo: m.nome }));
  }

  readonly opcoesPeriodo: OpcaoDropdown<number>[] = [
    { valor: 3, rotulo: 'Últimos 3 meses' },
    { valor: 6, rotulo: 'Últimos 6 meses' },
  ];

  get filtrosAtivos(): boolean {
    return this.territorioSelecionado !== null || this.periodoSelecionado !== PERIODO_PADRAO_MESES;
  }

  get competencia(): string {
    const nome = this.nomeCompetencia();
    return nome ? `Competência: ${nome}` : '';
  }

  private nomeCompetencia(): string | null {
    const periodo = this.variacoes[0]?.periodo_atual;
    if (!periodo) {
      return null;
    }
    const [ano, mes] = periodo.split('-').map(Number);
    const nomeMes = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(ano, mes - 1, 1));
    const nomeMesCapitalizado = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
    return `${nomeMesCapitalizado} de ${ano}`;
  }

  get alertaDestaque(): Alerta | null {
    if (this.alertas.length === 0) {
      return null;
    }
    return this.alertas.find((a) => a.gravidade === 'alta') ?? this.alertas[0];
  }

  municipioDoAlerta(municipioId: number): Municipio | undefined {
    return this.municipios.find((m) => m.id === municipioId);
  }

  numero(indice: number): string {
    return String(indice + 1).padStart(2, '0');
  }

  formatarNumero(n: number | null | undefined): string {
    return n == null ? '—' : new Intl.NumberFormat('pt-BR').format(n);
  }

  larguraBarra(variacaoPercentual: number): number {
    return Math.min(Math.abs(variacaoPercentual) * 10, 100);
  }

  aoMudarTerritorio(valor: number | null): void {
    this.territorioSelecionado = valor;
    this.carregarFiltrados();
  }

  aoMudarPeriodo(valor: number | null): void {
    this.periodoSelecionado = valor ?? PERIODO_PADRAO_MESES;
    this.carregarFiltrados();
  }

  limparFiltros(): void {
    this.territorioSelecionado = null;
    this.periodoSelecionado = PERIODO_PADRAO_MESES;
    this.carregarFiltrados();
  }

  escolhaFormatoAberta = false;

  private linhasIndicadores(): string[][] {
    return this.variacoes.map((v) => [
      v.nome_curto ?? v.nome,
      String(v.valor_medio_atual),
      `${v.variacao_percentual > 0 ? '+' : ''}${v.variacao_percentual}%`,
    ]);
  }

  private linhasAlertas(): string[][] {
    return this.alertas.map((a) => [
      this.municipioDoAlerta(a.municipio_id)?.nome ?? `Município #${a.municipio_id}`,
      a.indicador?.nome_curto ?? a.indicador?.nome ?? 'Indicador',
      rotuloPrioridade(a.gravidade),
    ]);
  }

  abrirEscolhaFormato(): void {
    this.escolhaFormatoAberta = true;
  }

  fecharEscolhaFormato(): void {
    this.escolhaFormatoAberta = false;
  }

  /** Resumo mensal em CSV: média/variação dos indicadores do mês de
   * competência atual + alertas ativos no mesmo mês, respeitando o filtro de
   * território selecionado — reaproveita os mesmos dados já carregados na
   * tela, sem nenhuma chamada ou valor inventado. */
  baixarCsv(): void {
    const periodo = this.variacoes[0]?.periodo_atual ?? '';
    const nomeMes = this.nomeCompetencia() ?? 'período atual';

    const indicadores = this.linhasIndicadores().map((l) => l.join(';')).join('\n');
    const alertas = this.linhasAlertas().map((l) => l.join(';')).join('\n');

    const conteudo = [
      `Relatório mensal;${nomeMes}`,
      'Os valores exibidos são demonstrativos (ver aviso na interface).',
      '',
      'Indicador;Valor médio;Variação (%)',
      indicadores || 'Nenhum indicador disponível para o período.',
      '',
      'Alertas ativos no mês',
      'Município;Indicador;Gravidade',
      alertas || 'Nenhum alerta ativo no período.',
    ].join('\n');

    const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-mensal${periodo ? '-' + periodo : ''}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.fecharEscolhaFormato();
  }

  /** Mesmo conteúdo do CSV, mas formatado como PDF com a identidade visual
   * do sistema (logo, cores e tipografia) — ver `relatorio-pdf.ts`. A
   * geração é assíncrona porque a biblioteca de PDF só é carregada neste
   * momento (lazy), então avisamos e tratamos falha de rede no download. */
  async baixarPdf(): Promise<void> {
    const periodo = this.variacoes[0]?.periodo_atual ?? '';
    const nomeMes = this.nomeCompetencia() ?? 'período atual';
    this.fecharEscolhaFormato();

    try {
      await gerarRelatorioPdf({
        titulo: 'Relatório mensal',
        subtitulo: nomeMes,
        nomeArquivo: `relatorio-mensal${periodo ? '-' + periodo : ''}.pdf`,
        secoes: [
          {
            titulo: 'Indicadores do mês',
            colunas: ['Indicador', 'Valor médio', 'Variação'],
            larguras: [90, 50, 38],
            linhas: this.linhasIndicadores(),
            vazioTexto: 'Nenhum indicador disponível para o período.',
          },
          {
            titulo: 'Alertas ativos no mês',
            colunas: ['Município', 'Indicador', 'Gravidade'],
            larguras: [60, 90, 28],
            linhas: this.linhasAlertas(),
            vazioTexto: 'Nenhum alerta ativo no período.',
          },
        ],
      });
    } catch {
      this.toastService.erro('Não foi possível gerar o PDF. Verifique sua conexão e tente novamente.');
    }
  }
}
