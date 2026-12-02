import type { jsPDF } from 'jspdf';

// Paleta reaproveitada de styles.css (--cor-sidebar, --cor-destaque-sidebar,
// --cor-acao-principal, --cor-titulo, --cor-texto-secundario) — o PDF usa
// exatamente as mesmas cores da interface, não uma paleta inventada.
const COR_SIDEBAR: [number, number, number] = [18, 51, 47];
const COR_DESTAQUE_SIDEBAR: [number, number, number] = [150, 247, 228];
const COR_ACAO_PRINCIPAL: [number, number, number] = [8, 125, 105];
const COR_TITULO: [number, number, number] = [2, 6, 24];
const COR_TEXTO_SECUNDARIO: [number, number, number] = [98, 116, 142];
const COR_TEXTO_AUXILIAR: [number, number, number] = [124, 138, 134];
const COR_LINHA: [number, number, number] = [223, 229, 225];

const MARGEM_X = 16;
const LARGURA_PAGINA = 210; // A4 retrato, mm
const ALTURA_PAGINA = 297;
const LARGURA_UTIL = LARGURA_PAGINA - MARGEM_X * 2;

export interface SecaoRelatorioPdf {
  titulo: string;
  colunas: string[];
  larguras: number[]; // mm, soma deve bater com LARGURA_UTIL
  linhas: string[][];
  vazioTexto?: string;
}

export interface RelatorioPdfOpcoes {
  titulo: string;
  subtitulo?: string;
  secoes: SecaoRelatorioPdf[];
  nomeArquivo: string;
}

/** Desenha, em vetor (sem imagem externa), o mesmo ícone de pulso usado na
 * marca do sistema (ver `.marca-icone` em app.component.css/html) — o
 * caminho SVG "M3 12h4l2-7 4 14 2-7h6" reaproveitado ponto a ponto, não um
 * logo novo. */
function desenharLogo(doc: jsPDF, x: number, y: number, tamanho: number): void {
  const raio = tamanho * 0.18;
  doc.setFillColor(...COR_DESTAQUE_SIDEBAR);
  doc.roundedRect(x, y, tamanho, tamanho, raio, raio, 'F');

  const escala = tamanho / 24;
  doc.setDrawColor(...COR_SIDEBAR);
  doc.setLineWidth(Math.max(tamanho * 0.09, 0.35));
  doc.lines(
    [
      [4 * escala, 0],
      [2 * escala, -7 * escala],
      [4 * escala, 14 * escala],
      [2 * escala, -7 * escala],
      [6 * escala, 0],
    ],
    x + 3 * escala,
    y + 12 * escala,
    [1, 1],
    'S',
  );
}

function desenharCabecalho(doc: jsPDF, opcoes: RelatorioPdfOpcoes): number {
  const tamanhoLogo = 9;
  const yTopo = 14;
  desenharLogo(doc, MARGEM_X, yTopo - tamanhoLogo / 2, tamanhoLogo);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COR_SIDEBAR);
  doc.text('Saúde Estratégica', MARGEM_X + tamanhoLogo + 3, yTopo - 1.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COR_TEXTO_AUXILIAR);
  doc.text('Apoio à decisão no SUS', MARGEM_X + tamanhoLogo + 3, yTopo + 3);

  doc.setDrawColor(...COR_LINHA);
  doc.setLineWidth(0.3);
  doc.line(MARGEM_X, yTopo + 7, MARGEM_X + LARGURA_UTIL, yTopo + 7);

  let y = yTopo + 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...COR_TITULO);
  doc.text(opcoes.titulo, MARGEM_X, y);

  if (opcoes.subtitulo) {
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COR_TEXTO_SECUNDARIO);
    doc.text(opcoes.subtitulo, MARGEM_X, y);
  }

  return y + 8;
}

function desenharRodape(doc: jsPDF): void {
  const y = ALTURA_PAGINA - 14;
  doc.setDrawColor(...COR_LINHA);
  doc.setLineWidth(0.3);
  doc.line(MARGEM_X, y, MARGEM_X + LARGURA_UTIL, y);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(...COR_TEXTO_AUXILIAR);
  doc.text('Os indicadores exibidos nesta versão são demonstrativos.', MARGEM_X, y + 5);

  const geradoEm = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date());
  doc.text(`Gerado em ${geradoEm}`, MARGEM_X + LARGURA_UTIL, y + 5, { align: 'right' });
}

function desenharSecao(doc: jsPDF, secao: SecaoRelatorioPdf, yInicial: number): number {
  let y = yInicial;

  if (y > ALTURA_PAGINA - 30) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(...COR_ACAO_PRINCIPAL);
  doc.circle(MARGEM_X + 1, y - 1.3, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COR_TITULO);
  doc.text(secao.titulo, MARGEM_X + 5, y);
  y += 6;

  if (secao.linhas.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COR_TEXTO_SECUNDARIO);
    doc.text(secao.vazioTexto ?? 'Nenhum dado disponível.', MARGEM_X, y);
    return y + 10;
  }

  const xColunas: number[] = [];
  let acumulado = MARGEM_X;
  for (const largura of secao.larguras) {
    xColunas.push(acumulado);
    acumulado += largura;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COR_TEXTO_SECUNDARIO);
  secao.colunas.forEach((coluna, i) => doc.text(coluna, xColunas[i], y));
  y += 2;
  doc.setDrawColor(...COR_LINHA);
  doc.setLineWidth(0.3);
  doc.line(MARGEM_X, y, MARGEM_X + LARGURA_UTIL, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COR_TITULO);
  for (const linha of secao.linhas) {
    if (y > ALTURA_PAGINA - 24) {
      doc.addPage();
      y = 20;
    }
    linha.forEach((valor, i) => doc.text(valor, xColunas[i], y));
    y += 6;
  }

  return y + 6;
}

/** Monta e baixa um PDF com a mesma identidade visual do sistema (logo,
 * cores, tipografia) a partir de seções de tabela simples — usado como
 * alternativa ao CSV em todo botão de "baixar dados" do sistema.
 *
 * O `jspdf` só é importado aqui dentro (lazy): é uma biblioteca pesada
 * (arrasta `html2canvas`/`canvg` como dependência, mesmo sem usarmos esses
 * recursos) e usada só quando o usuário escolhe "PDF" — carregá-la de
 * antemão infla o bundle inicial do app à toa. */
export async function gerarRelatorioPdf(opcoes: RelatorioPdfOpcoes): Promise<void> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });

  let y = desenharCabecalho(doc, opcoes);
  for (const secao of opcoes.secoes) {
    y = desenharSecao(doc, secao, y);
  }
  desenharRodape(doc);

  doc.save(opcoes.nomeArquivo);
}
