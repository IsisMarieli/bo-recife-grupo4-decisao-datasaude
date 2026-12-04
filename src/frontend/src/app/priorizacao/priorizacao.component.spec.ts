import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { AlertaService } from '../alerta.service';
import { Alerta } from '../models/alerta';
import { Municipio } from '../models/municipio';
import { MunicipioService } from '../municipio.service';
import { ToastService } from '../toast/toast.service';
import { PriorizacaoComponent } from './priorizacao.component';

const CHAVE_ARMAZENAMENTO = 'saude-estrategica:priorizacao';

function criarAlerta(id: number, municipioId: number, gravidade: 'baixa' | 'media' | 'alta'): Alerta {
  return {
    id,
    municipio_id: municipioId,
    tipo: 'limiar',
    gravidade,
    valor: 90,
    data: '2026-10-01',
    descricao: 'Acima do limiar de referência.',
    indicador: { nome: 'Ocupação de leitos', nome_curto: 'Ocupação de leitos', unidade: '%', fonte: null },
  };
}

function criarMunicipio(id: number, nome: string): Municipio {
  return {
    id,
    codigo_ibge: String(2600000 + id),
    nome,
    populacao: 100000,
    quantidade_ubs: 10,
    regiao_saude: { id: 1, nome: 'Região Metropolitana do Recife' },
    prioridade: null,
  };
}

describe('PriorizacaoComponent', () => {
  let fixture: ComponentFixture<PriorizacaoComponent>;
  let componente: PriorizacaoComponent;
  let alertaServiceSpy: jasmine.SpyObj<AlertaService>;
  let municipioServiceSpy: jasmine.SpyObj<MunicipioService>;
  let toastService: ToastService;

  const alertaAlta = criarAlerta(1, 10, 'alta');
  const alertaMedia = criarAlerta(2, 11, 'media');
  const municipios = [criarMunicipio(10, 'Olinda'), criarMunicipio(11, 'Petrolina')];

  function configurar(alertas: Alerta[] = [alertaAlta, alertaMedia]): void {
    alertaServiceSpy = jasmine.createSpyObj('AlertaService', ['listar']);
    municipioServiceSpy = jasmine.createSpyObj('MunicipioService', ['listar']);
    alertaServiceSpy.listar.and.returnValue(of(alertas));
    municipioServiceSpy.listar.and.returnValue(of(municipios));

    TestBed.configureTestingModule({
      imports: [PriorizacaoComponent],
      providers: [
        provideRouter([]),
        { provide: AlertaService, useValue: alertaServiceSpy },
        { provide: MunicipioService, useValue: municipioServiceSpy },
      ],
    });

    fixture = TestBed.createComponent(PriorizacaoComponent);
    componente = fixture.componentInstance;
    toastService = TestBed.inject(ToastService);
  }

  beforeEach(() => localStorage.removeItem(CHAVE_ARMAZENAMENTO));
  afterEach(() => localStorage.removeItem(CHAVE_ARMAZENAMENTO));

  describe('carregamento inicial', () => {
    beforeEach(() => configurar());

    it('coloca todos os alertas em Pendentes quando nao ha estado salvo', () => {
      fixture.detectChanges();
      expect(componente.pendentes.length).toBe(2);
      expect(componente.emAnalise.length).toBe(0);
      expect(componente.concluidas.length).toBe(0);
      expect(componente.carregando).toBeFalse();
    });

    it('cruza o municipio_id do alerta com os dados do municipio', () => {
      fixture.detectChanges();
      expect(componente.pendentes[0].municipio?.nome).toBe('Olinda');
    });

    it('restaura status, ordem, observacao e responsavel salvos no localStorage', () => {
      localStorage.setItem(
        CHAVE_ARMAZENAMENTO,
        JSON.stringify({
          1: { status: 'em_analise', ordem: 0, observacao: 'nota', responsavel: 'Ana' },
        }),
      );
      fixture.detectChanges();

      expect(componente.pendentes.length).toBe(1);
      expect(componente.emAnalise.length).toBe(1);
      expect(componente.emAnalise[0].alerta.id).toBe(1);
      expect(componente.emAnalise[0].observacao).toBe('nota');
      expect(componente.emAnalise[0].responsavel).toBe('Ana');
    });

    it('marca erro quando o carregamento falha', () => {
      alertaServiceSpy.listar.and.returnValue(new Observable((subscriber) => subscriber.error('falha')));
      fixture.detectChanges();
      expect(componente.erro).toBeTrue();
      expect(componente.carregando).toBeFalse();
    });
  });

  describe('regras de edicao e exclusao', () => {
    beforeEach(() => {
      configurar();
      fixture.detectChanges();
    });

    it('podeEditarOuExcluir e falso somente para itens concluidos', () => {
      const item = componente.pendentes[0];
      expect(componente.podeEditarOuExcluir(item)).toBeTrue();
      item.status = 'concluida';
      expect(componente.podeEditarOuExcluir(item)).toBeFalse();
    });

    it('podeExcluirDiretamente e falso para pendente de gravidade alta', () => {
      const itemAlta = componente.pendentes.find((i) => i.alerta.gravidade === 'alta')!;
      const itemMedia = componente.pendentes.find((i) => i.alerta.gravidade === 'media')!;
      expect(componente.podeExcluirDiretamente(itemAlta)).toBeFalse();
      expect(componente.podeExcluirDiretamente(itemMedia)).toBeTrue();
    });

    it('abrirEdicao preenche os campos do formulario e e bloqueado para item concluido', () => {
      const item = componente.pendentes[0];
      item.observacao = 'obs';
      item.responsavel = 'Ana';

      componente.abrirEdicao(item);
      expect(componente.itemEmEdicao).toBe(item);
      expect(componente.edicaoObservacao).toBe('obs');
      expect(componente.edicaoResponsavel).toBe('Ana');

      componente.fecharEdicao();
      item.status = 'concluida';
      componente.abrirEdicao(item);
      expect(componente.itemEmEdicao).toBeNull();
    });

    it('salvarEdicao atualiza observacao/responsavel e persiste', () => {
      const item = componente.pendentes[0];
      componente.abrirEdicao(item);
      componente.edicaoObservacao = '  nova nota  ';
      componente.edicaoResponsavel = '  Equipe  ';

      componente.salvarEdicao();

      expect(item.observacao).toBe('nova nota');
      expect(item.responsavel).toBe('Equipe');
      expect(componente.itemEmEdicao).toBeNull();
      const salvo = JSON.parse(localStorage.getItem(CHAVE_ARMAZENAMENTO)!);
      expect(salvo[item.alerta.id].observacao).toBe('nova nota');
    });

    it('salvarEdicao move o item de coluna quando o status muda', () => {
      const item = componente.pendentes[0];
      componente.abrirEdicao(item);
      componente.edicaoStatus = 'em_analise';

      componente.salvarEdicao();

      expect(componente.pendentes).not.toContain(item);
      expect(componente.emAnalise).toContain(item);
      expect(item.status).toBe('em_analise');
    });

    it('pedirExclusao bloqueia e avisa por toast quando o item e pendente de gravidade alta', () => {
      const itemAlta = componente.pendentes.find((i) => i.alerta.gravidade === 'alta')!;
      componente.pedirExclusao(itemAlta);
      expect(componente.itemParaExcluir).toBeNull();
      expect(toastService.toasts().some((t) => t.tipo === 'erro')).toBeTrue();
    });

    it('pedirExclusao abre confirmacao para item elegivel, e confirmarExclusao remove da lista', () => {
      const itemMedia = componente.pendentes.find((i) => i.alerta.gravidade === 'media')!;
      componente.pedirExclusao(itemMedia);
      expect(componente.itemParaExcluir).toBe(itemMedia);

      componente.confirmarExclusao();

      expect(componente.pendentes).not.toContain(itemMedia);
      expect(componente.itemParaExcluir).toBeNull();
      expect(toastService.toasts().some((t) => t.tipo === 'sucesso')).toBeTrue();
    });

    it('cancelarExclusao fecha o modal sem remover o item', () => {
      const item = componente.pendentes[0];
      componente.pedirExclusao(item);
      componente.cancelarExclusao();
      expect(componente.itemParaExcluir).toBeNull();
      expect(componente.pendentes).toContain(item);
    });
  });

  describe('reabertura de item concluido', () => {
    beforeEach(() => {
      configurar();
      fixture.detectChanges();
      const item = componente.pendentes[0];
      item.status = 'concluida';
      componente.pendentes = componente.pendentes.filter((i) => i !== item);
      componente.concluidas = [item];
    });

    it('pedirReabertura abre a confirmacao', () => {
      const item = componente.concluidas[0];
      componente.pedirReabertura(item);
      expect(componente.itemParaReabrir).toBe(item);
    });

    it('confirmarReabertura move o item para Em Analise e persiste', () => {
      const item = componente.concluidas[0];
      componente.pedirReabertura(item);

      componente.confirmarReabertura();

      expect(componente.concluidas).not.toContain(item);
      expect(componente.emAnalise).toContain(item);
      expect(item.status).toBe('em_analise');
      expect(componente.itemParaReabrir).toBeNull();
      expect(toastService.toasts().some((t) => t.mensagem.includes('Reaberto'))).toBeTrue();
    });
  });

  describe('aoSoltar (arrastar-e-soltar)', () => {
    beforeEach(() => {
      configurar();
      fixture.detectChanges();
    });

    it('reordena dentro da mesma coluna sem mudar o status', () => {
      const [primeiro, segundo] = componente.pendentes;
      const eventoFalso = {
        previousContainer: { data: componente.pendentes },
        container: { data: componente.pendentes },
        previousIndex: 0,
        currentIndex: 1,
      } as any;

      componente.aoSoltar(eventoFalso, 'pendente');

      expect(componente.pendentes[0]).toBe(segundo);
      expect(componente.pendentes[1]).toBe(primeiro);
      expect(primeiro.status).toBe('pendente');
    });

    it('move entre colunas e atualiza o status do item', () => {
      const item = componente.pendentes[0];
      const eventoFalso = {
        previousContainer: { data: componente.pendentes },
        container: { data: componente.emAnalise },
        previousIndex: 0,
        currentIndex: 0,
      } as any;

      componente.aoSoltar(eventoFalso, 'em_analise');

      expect(componente.pendentes).not.toContain(item);
      expect(componente.emAnalise).toContain(item);
      expect(item.status).toBe('em_analise');
    });

    it('bloqueia mover um item concluido para outra coluna e avisa por toast', () => {
      const item = componente.pendentes[0];
      item.status = 'concluida';
      componente.pendentes = [];
      componente.concluidas = [item];
      fixture.detectChanges();

      const eventoFalso = {
        previousContainer: { data: componente.concluidas },
        container: { data: componente.emAnalise },
        previousIndex: 0,
        currentIndex: 0,
      } as any;

      componente.aoSoltar(eventoFalso, 'em_analise');

      expect(componente.concluidas).toContain(item);
      expect(componente.emAnalise).not.toContain(item);
      expect(toastService.toasts().some((t) => t.tipo === 'erro')).toBeTrue();
    });
  });

  describe('persistencia', () => {
    it('ignora JSON invalido no localStorage em vez de quebrar o carregamento', () => {
      localStorage.setItem(CHAVE_ARMAZENAMENTO, '{json invalido');
      configurar();
      fixture.detectChanges();
      expect(componente.pendentes.length).toBe(2);
    });

    it('avisa por toast quando localStorage.setItem falha (ex.: quota excedida)', () => {
      configurar();
      fixture.detectChanges();
      spyOn(localStorage, 'setItem').and.throwError('QuotaExceededError');

      componente.pedirExclusao(componente.pendentes.find((i) => i.alerta.gravidade === 'media')!);
      componente.confirmarExclusao();

      expect(toastService.toasts().some((t) => t.mensagem.includes('salvar as alterações'))).toBeTrue();
    });
  });
});
