import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { erroInterceptor } from './erro.interceptor';
import { ToastService } from './toast/toast.service';

describe('erroInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let toastService: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([erroInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    toastService = TestBed.inject(ToastService);
  });

  afterEach(() => httpMock.verify());

  it('nao dispara toast quando a requisicao tem sucesso', () => {
    http.get('/ok').subscribe();
    httpMock.expectOne('/ok').flush({});
    expect(toastService.toasts().length).toBe(0);
  });

  it('dispara toast de "sem conexao" para status 0', () => {
    http.get('/falha').subscribe({ error: () => {} });
    httpMock.expectOne('/falha').error(new ProgressEvent('error'), { status: 0 });
    expect(toastService.toasts()[0].mensagem).toContain('conectar à API');
  });

  it('dispara toast de "nao encontrado" para status 404', () => {
    http.get('/falha').subscribe({ error: () => {} });
    httpMock.expectOne('/falha').flush('nao encontrado', { status: 404, statusText: 'Not Found' });
    expect(toastService.toasts()[0].mensagem).toContain('não foram encontrados');
  });

  it('dispara toast de "erro do servidor" para status 500+', () => {
    http.get('/falha').subscribe({ error: () => {} });
    httpMock.expectOne('/falha').flush('erro', { status: 500, statusText: 'Internal Server Error' });
    expect(toastService.toasts()[0].mensagem).toContain('erro inesperado');
  });

  it('propaga o erro adiante (nao o engole silenciosamente)', (done) => {
    http.get('/falha').subscribe({
      next: () => fail('nao deveria ter sucesso'),
      error: (erro) => {
        expect(erro.status).toBe(404);
        done();
      },
    });
    httpMock.expectOne('/falha').flush('x', { status: 404, statusText: 'Not Found' });
  });
});
