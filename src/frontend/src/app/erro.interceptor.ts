import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { ToastService } from './toast/toast.service';

function mensagemPara(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível conectar à API. Verifique sua conexão ou se o servidor está em execução.';
  }
  if (erro.status === 404) {
    return 'Os dados solicitados não foram encontrados.';
  }
  if (erro.status >= 500) {
    return 'O servidor encontrou um erro inesperado. Tente novamente em instantes.';
  }
  return `Falha ao comunicar com a API (${erro.status}).`;
}

/** Captura qualquer erro de requisição HTTP e dispara um toast — garante que
 * nenhuma falha de API passe em silêncio, sem precisar repetir tratamento em
 * cada chamada de serviço. */
export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse) {
        toastService.erro(mensagemPara(erro));
      }
      return throwError(() => erro);
    }),
  );
};
