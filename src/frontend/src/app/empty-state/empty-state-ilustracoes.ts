/** Ilustrações SVG minimalistas para o EmptyStateComponent. Usam apenas as
 * variáveis de cor já definidas em styles.css (tons neutros da paleta). */

export const ILUSTRACAO_AGUARDANDO_FILTRO = `
<svg viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="4" y="4" width="80" height="80" rx="16" stroke="var(--cor-mapa-neutro)" stroke-width="2" stroke-dasharray="5 6" />
  <path d="M28 30h32l-10 14v11l-12 4V44L28 30Z" fill="var(--cor-fundo-icone)" stroke="var(--cor-texto-auxiliar)" stroke-width="2" stroke-linejoin="round" />
</svg>
`;

export const ILUSTRACAO_SEM_DADOS = `
<svg viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="20" y="10" width="38" height="50" rx="4" fill="var(--cor-superficie)" stroke="var(--cor-mapa-neutro)" stroke-width="2" stroke-dasharray="4 4" />
  <line x1="27" y1="23" x2="51" y2="23" stroke="var(--cor-mapa-neutro)" stroke-width="2" stroke-linecap="round" />
  <line x1="27" y1="31" x2="51" y2="31" stroke="var(--cor-mapa-neutro)" stroke-width="2" stroke-linecap="round" />
  <line x1="27" y1="39" x2="43" y2="39" stroke="var(--cor-mapa-neutro)" stroke-width="2" stroke-linecap="round" />
  <circle cx="60" cy="58" r="13" fill="var(--cor-superficie)" stroke="var(--cor-texto-auxiliar)" stroke-width="2.5" />
  <text x="60" y="63" font-size="13" text-anchor="middle" fill="var(--cor-texto-auxiliar)" font-weight="700">?</text>
  <line x1="69" y1="67" x2="76" y2="74" stroke="var(--cor-texto-auxiliar)" stroke-width="3" stroke-linecap="round" />
</svg>
`;
