import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DropdownComponent, OpcaoDropdown } from './dropdown.component';

describe('DropdownComponent', () => {
  let fixture: ComponentFixture<DropdownComponent<string>>;
  let componente: DropdownComponent<string>;

  const opcoes: OpcaoDropdown<string>[] = [
    { valor: 'recife', rotulo: 'Recife' },
    { valor: 'olinda', rotulo: 'Olinda' },
    { valor: 'bloqueado', rotulo: 'Indisponível', desabilitado: true },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DropdownComponent] });
    fixture = TestBed.createComponent<DropdownComponent<string>>(DropdownComponent);
    componente = fixture.componentInstance;
    componente.opcoes = opcoes;
    componente.rotuloPadrao = 'Selecionar';
    fixture.detectChanges();
  });

  it('comeca fechado e mostra o rotulo padrao sem valor selecionado', () => {
    expect(componente.aberto).toBeFalse();
    expect(componente.rotuloSelecionado).toBe('Selecionar');
  });

  it('alternar() abre e fecha o painel', () => {
    componente.alternar();
    expect(componente.aberto).toBeTrue();
    componente.alternar();
    expect(componente.aberto).toBeFalse();
  });

  it('selecionar() define o valor, emite valorChange e fecha o painel', () => {
    const valoresEmitidos: (string | null)[] = [];
    componente.valorChange.subscribe((v) => valoresEmitidos.push(v));
    componente.aberto = true;

    componente.selecionar(opcoes[0]);

    expect(componente.valor).toBe('recife');
    expect(componente.rotuloSelecionado).toBe('Recife');
    expect(valoresEmitidos).toEqual(['recife']);
    expect(componente.aberto).toBeFalse();
  });

  it('selecionar() ignora uma opcao desabilitada', () => {
    const valoresEmitidos: (string | null)[] = [];
    componente.valorChange.subscribe((v) => valoresEmitidos.push(v));

    componente.selecionar(opcoes[2]);

    expect(componente.valor).toBeNull();
    expect(valoresEmitidos).toEqual([]);
  });

  it('limpar() zera o valor e emite null', () => {
    const valoresEmitidos: (string | null)[] = [];
    componente.selecionar(opcoes[0]);
    componente.valorChange.subscribe((v) => valoresEmitidos.push(v));

    componente.limpar();

    expect(componente.valor).toBeNull();
    expect(valoresEmitidos).toEqual([null]);
  });

  it('Esc fecha o painel quando esta aberto', () => {
    componente.aberto = true;
    componente.aoPressionarEsc();
    expect(componente.aberto).toBeFalse();
  });

  it('clicar fora do componente fecha o painel', () => {
    componente.aberto = true;
    const alvoFora = document.createElement('div');
    document.body.appendChild(alvoFora);

    componente.aoClicarFora({ target: alvoFora } as unknown as MouseEvent);

    expect(componente.aberto).toBeFalse();
    alvoFora.remove();
  });

  it('clicar dentro do proprio componente nao fecha o painel', () => {
    componente.aberto = true;
    const alvoDentro = fixture.nativeElement as HTMLElement;

    componente.aoClicarFora({ target: alvoDentro } as unknown as MouseEvent);

    expect(componente.aberto).toBeTrue();
  });
});
