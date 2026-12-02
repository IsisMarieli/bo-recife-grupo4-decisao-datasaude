import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AlertaService } from '../alerta.service';
import { OpcaoDropdown, DropdownComponent } from '../dropdown/dropdown.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ModalComponent } from '../modal/modal.component';
import { Alerta } from '../models/alerta';
import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';
import { corPrioridade, rotuloPrioridade } from '../prioridade';
import { ToastService } from '../toast/toast.service';

export type StatusPrioridade = 'pendente' | 'em_analise' | 'concluida';

interface ItemPendente {
  alerta: Alerta;
  municipio: Municipio | null;
  status: StatusPrioridade;
  observacao: string;
  responsavel: string;
}

interface EstadoPersistido {
  status: StatusPrioridade;
  ordem: number;
  observacao: string;
  responsavel: string;
}

const CHAVE_ARMAZENAMENTO = 'saude-estrategica:priorizacao';

/** Um item "Concluída" é um estado final: não pode ser editado, excluído nem
 * arrastado de volta para outra coluna — representa um registro histórico de
 * uma ação já encerrada. Um item "Pendente" de gravidade alta não pode ser
 * excluído diretamente: precisa antes ser movido para "Em Análise", o que
 * evita descartar silenciosamente um alerta epidemiológico crítico. */
function podeEditarOuExcluir(item: ItemPendente): boolean {
  return item.status !== 'concluida';
}

function podeExcluirDiretamente(item: ItemPendente): boolean {
  return podeEditarOuExcluir(item) && !(item.status === 'pendente' && item.alerta.gravidade === 'alta');
}

@Component({
  selector: 'app-priorizacao',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, EmptyStateComponent, DragDropModule, ModalComponent, DropdownComponent],
  templateUrl: './priorizacao.component.html',
  styleUrl: './priorizacao.component.css',
})
export class PriorizacaoComponent implements OnInit {
  pendentes: ItemPendente[] = [];
  emAnalise: ItemPendente[] = [];
  concluidas: ItemPendente[] = [];
  carregando = true;
  erro = false;

  itemEmEdicao: ItemPendente | null = null;
  edicaoObservacao = '';
  edicaoResponsavel = '';
  edicaoStatus: StatusPrioridade = 'pendente';

  itemParaExcluir: ItemPendente | null = null;
  itemParaReabrir: ItemPendente | null = null;

  readonly corPrioridade = corPrioridade;
  readonly rotuloPrioridade = rotuloPrioridade;
  readonly podeEditarOuExcluir = podeEditarOuExcluir;
  readonly podeExcluirDiretamente = podeExcluirDiretamente;

  readonly opcoesStatus: OpcaoDropdown<StatusPrioridade>[] = [
    { valor: 'pendente', rotulo: 'Pendente' },
    { valor: 'em_analise', rotulo: 'Em Análise' },
    { valor: 'concluida', rotulo: 'Concluída' },
  ];

  constructor(
    private readonly alertaService: AlertaService,
    private readonly municipioService: MunicipioService,
    private readonly toastService: ToastService,
  ) {}

  ngOnInit(): void {
    forkJoin({
      alertas: this.alertaService.listar(),
      municipios: this.municipioService.listar(),
    }).subscribe({
      next: ({ alertas, municipios }) => {
        const porId = new Map(municipios.map((m) => [m.id, m]));
        const persistido = this.lerPersistido();

        const itens = alertas.map((alerta): ItemPendente => {
          const salvo = persistido[alerta.id];
          return {
            alerta,
            municipio: porId.get(alerta.municipio_id) ?? null,
            status: salvo?.status ?? 'pendente',
            observacao: salvo?.observacao ?? '',
            responsavel: salvo?.responsavel ?? '',
          };
        });

        const porOrdem = (a: ItemPendente, b: ItemPendente) =>
          (persistido[a.alerta.id]?.ordem ?? 0) - (persistido[b.alerta.id]?.ordem ?? 0);

        this.pendentes = itens.filter((i) => i.status === 'pendente').sort(porOrdem);
        this.emAnalise = itens.filter((i) => i.status === 'em_analise').sort(porOrdem);
        this.concluidas = itens.filter((i) => i.status === 'concluida').sort(porOrdem);
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      },
    });
  }

  private listaPorStatus(status: StatusPrioridade): ItemPendente[] {
    if (status === 'pendente') return this.pendentes;
    if (status === 'em_analise') return this.emAnalise;
    return this.concluidas;
  }

  aoSoltar(evento: CdkDragDrop<ItemPendente[]>, statusDestino: StatusPrioridade): void {
    const item = evento.previousContainer.data[evento.previousIndex];

    if (evento.previousContainer !== evento.container && !podeEditarOuExcluir(item)) {
      this.toastService.erro(
        'Itens concluídos ficam travados: representam um registro histórico e não podem voltar para outra coluna.',
      );
      return;
    }

    if (evento.previousContainer === evento.container) {
      moveItemInArray(evento.container.data, evento.previousIndex, evento.currentIndex);
    } else {
      transferArrayItem(evento.previousContainer.data, evento.container.data, evento.previousIndex, evento.currentIndex);
      item.status = statusDestino;
    }

    this.persistir();
  }

  abrirEdicao(item: ItemPendente): void {
    if (!podeEditarOuExcluir(item)) {
      return;
    }
    this.itemEmEdicao = item;
    this.edicaoObservacao = item.observacao;
    this.edicaoResponsavel = item.responsavel;
    this.edicaoStatus = item.status;
  }

  fecharEdicao(): void {
    this.itemEmEdicao = null;
  }

  salvarEdicao(): void {
    const item = this.itemEmEdicao;
    if (!item) {
      return;
    }

    item.observacao = this.edicaoObservacao.trim();
    item.responsavel = this.edicaoResponsavel.trim();

    if (this.edicaoStatus !== item.status) {
      const origem = this.listaPorStatus(item.status);
      const destino = this.listaPorStatus(this.edicaoStatus);
      const indice = origem.indexOf(item);
      if (indice !== -1) {
        origem.splice(indice, 1);
      }
      item.status = this.edicaoStatus;
      destino.push(item);
    }

    this.persistir();
    this.toastService.sucesso('Alterações salvas.');
    this.itemEmEdicao = null;
  }

  pedirExclusao(item: ItemPendente): void {
    if (!podeEditarOuExcluir(item)) {
      return;
    }
    if (!podeExcluirDiretamente(item)) {
      this.toastService.erro(
        'Alertas pendentes de gravidade alta não podem ser removidos diretamente — mova para "Em Análise" antes de excluir.',
      );
      return;
    }
    this.itemParaExcluir = item;
  }

  cancelarExclusao(): void {
    this.itemParaExcluir = null;
  }

  confirmarExclusao(): void {
    const item = this.itemParaExcluir;
    if (!item) {
      return;
    }
    const lista = this.listaPorStatus(item.status);
    const indice = lista.indexOf(item);
    if (indice !== -1) {
      lista.splice(indice, 1);
    }
    this.itemParaExcluir = null;
    this.persistir();
    this.toastService.sucesso('Removido da lista de priorização.');
  }

  /** Válvula de escape da trava de "Concluída": cobre o caso de erro do
   * usuário (marcou como concluído por engano) ou necessidade real de
   * reabrir a análise — exige confirmação explícita, já que normalmente
   * concluído é estado final. */
  pedirReabertura(item: ItemPendente): void {
    this.itemParaReabrir = item;
  }

  cancelarReabertura(): void {
    this.itemParaReabrir = null;
  }

  confirmarReabertura(): void {
    const item = this.itemParaReabrir;
    if (!item) {
      return;
    }
    const indice = this.concluidas.indexOf(item);
    if (indice !== -1) {
      this.concluidas.splice(indice, 1);
    }
    item.status = 'em_analise';
    this.emAnalise.push(item);

    this.itemParaReabrir = null;
    this.persistir();
    this.toastService.sucesso('Reaberto e movido para Em Análise.');
  }

  private lerPersistido(): Record<number, EstadoPersistido> {
    try {
      const bruto = localStorage.getItem(CHAVE_ARMAZENAMENTO);
      return bruto ? (JSON.parse(bruto) as Record<number, EstadoPersistido>) : {};
    } catch {
      return {};
    }
  }

  private persistir(): void {
    const estado: Record<number, EstadoPersistido> = {};
    for (const [status, lista] of [
      ['pendente', this.pendentes],
      ['em_analise', this.emAnalise],
      ['concluida', this.concluidas],
    ] as [StatusPrioridade, ItemPendente[]][]) {
      lista.forEach((item, ordem) => {
        estado[item.alerta.id] = {
          status,
          ordem,
          observacao: item.observacao,
          responsavel: item.responsavel,
        };
      });
    }

    try {
      localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
    } catch {
      this.toastService.erro('Não foi possível salvar as alterações neste navegador.');
    }
  }
}
