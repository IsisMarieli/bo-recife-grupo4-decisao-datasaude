import { fakeAsync, tick } from '@angular/core/testing';

import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    service = new ToastService();
  });

  it('comeca sem nenhum toast', () => {
    expect(service.toasts()).toEqual([]);
  });

  it('erro() adiciona um toast do tipo "erro" com a mensagem informada', () => {
    service.erro('Falha ao salvar.');
    const [toast] = service.toasts();
    expect(toast.tipo).toBe('erro');
    expect(toast.mensagem).toBe('Falha ao salvar.');
  });

  it('sucesso() e info() adicionam toasts com os tipos corretos', () => {
    service.sucesso('Salvo.');
    service.info('Atencao.');
    const tipos = service.toasts().map((t) => t.tipo);
    expect(tipos).toEqual(['sucesso', 'info']);
  });

  it('cada toast recebe um id unico, em ordem de chegada', () => {
    service.erro('primeiro');
    service.erro('segundo');
    const [a, b] = service.toasts();
    expect(a.id).not.toBe(b.id);
  });

  it('dispensar() remove apenas o toast com o id informado', () => {
    service.erro('fica');
    service.erro('some');
    const idParaRemover = service.toasts()[1].id;

    service.dispensar(idParaRemover);

    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].mensagem).toBe('fica');
  });

  it('dispensa automaticamente um toast apos 6 segundos', fakeAsync(() => {
    service.erro('temporario');
    expect(service.toasts().length).toBe(1);

    tick(5999);
    expect(service.toasts().length).toBe(1);

    tick(1);
    expect(service.toasts().length).toBe(0);
  }));
});
