import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ILUSTRACAO_AGUARDANDO_FILTRO, ILUSTRACAO_SEM_DADOS } from './empty-state-ilustracoes';
import { EmptyStateComponent } from './empty-state.component';

describe('EmptyStateComponent', () => {
  let fixture: ComponentFixture<EmptyStateComponent>;
  let componente: EmptyStateComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [EmptyStateComponent] });
    fixture = TestBed.createComponent(EmptyStateComponent);
    componente = fixture.componentInstance;
  });

  it('exibe titulo e descricao informados', () => {
    componente.title = 'Nenhum alerta pendente';
    componente.description = 'Tudo em dia por aqui.';
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.empty-state-titulo')?.textContent).toBe('Nenhum alerta pendente');
    expect(el.querySelector('.empty-state-descricao')?.textContent).toBe('Tudo em dia por aqui.');
  });

  it('nao renderiza paragrafo de descricao quando ela esta vazia', () => {
    componente.title = 'Sem filtro aplicado';
    componente.description = '';
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.empty-state-descricao')).toBeNull();
  });

  // O DOM reserializa SVG (self-closing "/>" vira tag aberta/fechada), entao
  // comparamos por um trecho que identifica cada ilustracao, nao a string
  // inteira — equivalente em valor, robusto a normalizacao do navegador.
  it('usa a ilustracao "aguardando filtro" por padrao (type initial)', () => {
    componente.type = 'initial';
    fixture.detectChanges();
    const svgRenderizado = fixture.nativeElement.querySelector('.empty-state-icone')?.innerHTML ?? '';
    expect(svgRenderizado).toContain('M28 30h32l-10 14v11l-12 4V44L28 30Z');
    expect(ILUSTRACAO_AGUARDANDO_FILTRO).toContain('M28 30h32l-10 14v11l-12 4V44L28 30Z');
  });

  it('usa a ilustracao "sem dados" quando type e no-data', () => {
    componente.type = 'no-data';
    fixture.detectChanges();
    const svgRenderizado = fixture.nativeElement.querySelector('.empty-state-icone')?.innerHTML ?? '';
    expect(svgRenderizado).toContain('cx="60" cy="58" r="13"');
    expect(ILUSTRACAO_SEM_DADOS).toContain('cx="60" cy="58" r="13"');
  });

  it('customIcon tem prioridade sobre a ilustracao padrao do type', () => {
    const iconePersonalizado = '<svg><circle></circle></svg>';
    componente.type = 'no-data';
    componente.customIcon = iconePersonalizado;
    fixture.detectChanges();
    const svgRenderizado = fixture.nativeElement.querySelector('.empty-state-icone')?.innerHTML.trim();
    expect(svgRenderizado).toBe(iconePersonalizado);
  });
});
