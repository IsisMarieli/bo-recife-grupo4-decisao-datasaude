import { environment } from '../environments/environment';
import { environment as environmentProd } from '../environments/environment.prod';

function resolverApiBaseUrl(): string {
  const configurado = environment.apiBaseUrl;
  const rodandoLocalmente = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  // Proteção contra um build de produção que, por configuração incorreta do
  // provedor de hospedagem (ex.: build command sem a configuração
  // "production" do Angular), acaba não trocando `environment.ts` por
  // `environment.prod.ts`. Se o app está rodando em um domínio público mas a
  // URL configurada ainda aponta para localhost, usa a URL de produção em
  // vez de tentar (e falhar, por restrição de segurança do navegador) uma
  // requisição ao loopback de quem acessa o site.
  if (!rodandoLocalmente && configurado.includes('localhost')) {
    return environmentProd.apiBaseUrl;
  }
  return configurado;
}

export const API_BASE_URL = resolverApiBaseUrl();
