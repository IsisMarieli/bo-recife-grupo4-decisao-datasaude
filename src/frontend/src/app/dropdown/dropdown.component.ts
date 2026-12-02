import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
} from '@angular/core';

export interface OpcaoDropdown<T = string> {
  valor: T;
  rotulo: string;
  desabilitado?: boolean;
}

/** Dropdown customizado (substitui `<select>` nativo): necessário sempre que
 * o visual do painel de opções precisar ser controlado via CSS (raio só
 * embaixo, colado ao gatilho, cursor por opção) — algo que o `<select>` do
 * navegador não permite estilizar. */
@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.css',
  host: {
    '[class.aberto]': 'aberto',
  },
})
export class DropdownComponent<T = string> {
  @Input() opcoes: OpcaoDropdown<T>[] = [];
  @Input() valor: T | null = null;
  @Input() rotuloPadrao = 'Selecionar';
  @Input() permitirLimpar = true;
  /** Ícone opcional exibido antes do rótulo selecionado. */
  @Input() icone: 'nenhum' | 'localizacao' | 'calendario' = 'nenhum';
  @Output() valorChange = new EventEmitter<T | null>();

  aberto = false;

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  get rotuloSelecionado(): string {
    return this.opcoes.find((o) => o.valor === this.valor)?.rotulo ?? this.rotuloPadrao;
  }

  alternar(): void {
    this.aberto = !this.aberto;
  }

  selecionar(opcao: OpcaoDropdown<T>): void {
    if (opcao.desabilitado) {
      return;
    }
    this.valor = opcao.valor;
    this.valorChange.emit(opcao.valor);
    this.aberto = false;
  }

  limpar(): void {
    this.valor = null;
    this.valorChange.emit(null);
    this.aberto = false;
  }

  @HostListener('document:click', ['$event'])
  aoClicarFora(evento: MouseEvent): void {
    if (this.aberto && !this.elementRef.nativeElement.contains(evento.target as Node)) {
      this.aberto = false;
    }
  }

  @HostListener('document:keydown.escape')
  aoPressionarEsc(): void {
    this.aberto = false;
  }
}
