import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

/** Shell genérico de modal (backdrop + cartão + cabeçalho + rodapé de ações),
 * reaproveitado por diálogos de confirmação e de edição via projeção de
 * conteúdo (`<ng-content>`). */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.css',
})
export class ModalComponent {
  @Input() titulo = '';
  @Input() tamanho: 'padrao' | 'pequeno' = 'padrao';
  @Output() fechar = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  aoPressionarEsc(): void {
    this.fechar.emit();
  }

  aoClicarBackdrop(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.fechar.emit();
    }
  }
}
