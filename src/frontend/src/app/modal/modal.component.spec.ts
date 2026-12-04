import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  let fixture: ComponentFixture<ModalComponent>;
  let componente: ModalComponent;
  let fechado: number;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ModalComponent] });
    fixture = TestBed.createComponent(ModalComponent);
    componente = fixture.componentInstance;
    fechado = 0;
    componente.fechar.subscribe(() => fechado++);
    fixture.detectChanges();
  });

  it('exibe o titulo informado', () => {
    componente.titulo = 'Remover da priorização';
    fixture.detectChanges();
    const h3 = (fixture.nativeElement as HTMLElement).querySelector('.modal-cabecalho h3');
    expect(h3?.textContent).toContain('Remover da priorização');
  });

  it('Esc emite fechar', () => {
    componente.aoPressionarEsc();
    expect(fechado).toBe(1);
  });

  it('clicar exatamente no backdrop (fora do cartao) emite fechar', () => {
    const elementoBackdrop = document.createElement('div');
    const evento = { target: elementoBackdrop, currentTarget: elementoBackdrop } as unknown as MouseEvent;

    componente.aoClicarBackdrop(evento);

    expect(fechado).toBe(1);
  });

  it('clicar dentro do cartao (target != currentTarget) nao emite fechar', () => {
    const backdrop = document.createElement('div');
    const cartao = document.createElement('div');
    const evento = { target: cartao, currentTarget: backdrop } as unknown as MouseEvent;

    componente.aoClicarBackdrop(evento);

    expect(fechado).toBe(0);
  });

  it('o botao de fechar (X) do cabecalho emite fechar ao ser clicado', () => {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.modal-fechar')?.click();
    expect(fechado).toBe(1);
  });
});
