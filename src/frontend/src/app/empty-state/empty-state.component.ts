import { Component, Input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { ILUSTRACAO_AGUARDANDO_FILTRO, ILUSTRACAO_SEM_DADOS } from './empty-state-ilustracoes';

export type TipoEstadoVazio = 'initial' | 'no-data';

/** Estado vazio reutilizável: diferencia "usuário ainda não aplicou filtro"
 * (initial) de "filtro aplicado mas sem resultados" (no-data). */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-state">
      <div class="empty-state-icone" [innerHTML]="icone"></div>
      <h3 class="empty-state-titulo">{{ title }}</h3>
      @if (description) {
        <p class="empty-state-descricao">{{ description }}</p>
      }
    </div>
  `,
  styleUrl: './empty-state.component.css',
})
export class EmptyStateComponent {
  @Input() type: TipoEstadoVazio = 'initial';
  @Input() title = '';
  @Input() description = '';
  @Input() customIcon?: string;

  constructor(private readonly sanitizer: DomSanitizer) {}

  get icone(): SafeHtml {
    const svg =
      this.customIcon ?? (this.type === 'no-data' ? ILUSTRACAO_SEM_DADOS : ILUSTRACAO_AGUARDANDO_FILTRO);
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
