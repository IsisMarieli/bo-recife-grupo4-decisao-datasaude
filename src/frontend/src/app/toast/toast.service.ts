import { Injectable, signal } from '@angular/core';

export type TipoToast = 'erro' | 'sucesso' | 'info';

export interface Toast {
  id: number;
  tipo: TipoToast;
  mensagem: string;
}

const DURACAO_MS = 6000;

/** Fila global de notificações. Renderizada uma única vez por
 * `ToastComponent` (montado no `app.component`). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private proximoId = 1;
  readonly toasts = signal<Toast[]>([]);

  erro(mensagem: string): void {
    this.exibir('erro', mensagem);
  }

  sucesso(mensagem: string): void {
    this.exibir('sucesso', mensagem);
  }

  info(mensagem: string): void {
    this.exibir('info', mensagem);
  }

  dispensar(id: number): void {
    this.toasts.update((atuais) => atuais.filter((t) => t.id !== id));
  }

  private exibir(tipo: TipoToast, mensagem: string): void {
    const id = this.proximoId++;
    this.toasts.update((atuais) => [...atuais, { id, tipo, mensagem }]);
    setTimeout(() => this.dispensar(id), DURACAO_MS);
  }
}
