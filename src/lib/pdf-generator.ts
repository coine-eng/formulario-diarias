import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateAsset from "@/assets/ficha_template.pdf.asset.json";
import type { FormValues } from "./form-schema";

const PAGE_H = 842.04;
const MIN_SIZE = 5.2;
const PAD = 3;

// Checkbox positions (top-based coords) — measured from open-paren "(" glyphs
// in the official template Nova_ficha_02.pdf.
const CHECK: Record<string, { x: number; top: number }> = {
  "estado:SOLTEIRO":   { x: 484, top: 183 },
  "estado:CASADO":     { x: 535, top: 183 },
  "estado:DIVORCIADO": { x: 455, top: 194 },
  "estado:SEPARADO":   { x: 515, top: 194 },
  "estado:VIÚVO":      { x: 424, top: 205 },
  "etnia:BRANCA":      { x: 323, top: 217 },
  "etnia:PRETA":       { x: 373, top: 217 },
  "etnia:PARDA":       { x: 415, top: 217 },
  "etnia:AMARELA":     { x: 461, top: 217 },
  "etnia:INDÍGENA":    { x: 517, top: 217 },
  "sexo:FEMININO":     { x: 421, top: 261 },
  "sexo:MASCULINO":    { x: 494, top: 261 },
};

function y(top: number) {
  return PAGE_H - top - 8;
}

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function fmtDateBR(iso: string) {
  if (!iso) return "";
  const [Y, M, D] = iso.split("-");
  if (!Y || !M || !D) return iso;
  return `${D}/${M}/${Y}`;
}

export async function generateFichaPdf(data: FormValues): Promise<Uint8Array> {
  const res = await fetch(templateAsset.url);
  const bytes = await res.arrayBuffer();
  const pdf = await PDFDocument.load(bytes);
  // O template oficial possui uma segunda página apenas com a linha
  // "OU CONFORME DOCUMENTO DE IDENTIDADE (NÃO RUBRICAR)". Regra desta versão:
  // toda a ficha deve ser exportada em uma única página. Removemos a página
  // 2 e redesenhamos a linha auxiliar no rodapé da página 1.
  while (pdf.getPageCount() > 1) {
    pdf.removePage(1);
  }
  const page = pdf.getPages()[0];
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  // Todos os dados dinâmicos em preto (#000000)
  const color = rgb(0, 0, 0);

  const draw = (
    text: string,
    x: number,
    top: number,
    opts: {
      size?: number;
      maxWidth?: number;
      bold?: boolean;
      align?: "left" | "center" | "right";
    } = {},
  ) => {
    if (text == null || text === "") return;
    const useFont = opts.bold ? fontBold : font;
    const maxSize = opts.size ?? 10;
    const t = String(text).trim();
    const available = opts.maxWidth ? Math.max(10, opts.maxWidth - PAD * 2) : Infinity;

    // Auto-fit: start at max, shrink to MIN_SIZE (7pt) until the text fits.
    let size = maxSize;
    if (Number.isFinite(available)) {
      while (size > MIN_SIZE && useFont.widthOfTextAtSize(t, size) > available) {
        size -= 0.5;
      }
      if (size < MIN_SIZE) size = MIN_SIZE;
    }

    const w = useFont.widthOfTextAtSize(t, size);
    let drawX = x + PAD;
    if (opts.maxWidth && opts.align === "center") {
      drawX = x + (opts.maxWidth - w) / 2;
    } else if (opts.maxWidth && opts.align === "right") {
      drawX = x + opts.maxWidth - w - PAD;
    }

    // Baseline preserved from previous layout; vertical centering handled by
    // keeping size within the row height (~12pt) — smaller fonts sit slightly
    // above the baseline, still comfortably inside the box.
    const baseline = y(top) + (maxSize - size) * 0.35;
    page.drawText(t, { x: drawX, y: baseline, size, font: useFont, color });
  };

  const drawBox = (
    text: string,
    x1: number,
    x2: number,
    top: number,
    bottom: number,
    opts: {
      size?: number;
      bold?: boolean;
      align?: "left" | "center" | "right";
    } = {},
  ) => {
    if (text == null || text === "") return;
    const useFont = opts.bold ? fontBold : font;
    const maxSize = opts.size ?? 9;
    const t = String(text).trim();
    const available = Math.max(8, x2 - x1 - PAD * 2);
    let size = maxSize;

    while (size > MIN_SIZE && useFont.widthOfTextAtSize(t, size) > available) {
      size -= 0.25;
    }
    if (size < MIN_SIZE) size = MIN_SIZE;

    const w = useFont.widthOfTextAtSize(t, size);
    let drawX = x1 + PAD;
    if (opts.align === "center") {
      drawX = x1 + (x2 - x1 - w) / 2;
    } else if (opts.align === "right") {
      drawX = x2 - w - PAD;
    }

    // Baseline fica 2pt acima da borda inferior do campo, deixando o texto
    // "assentado" sobre a linha de preenchimento (como se preenchido à mão),
    // igual em todos os campos para manter padrão visual consistente.
    const baselineFromTop = bottom - 2;
    page.drawText(t, {
      x: Math.max(x1 + PAD, drawX),
      y: PAGE_H - baselineFromTop,
      size,
      font: useFont,
      color,
    });
  };

  const check = (key: string) => {
    const p = CHECK[key];
    if (!p) return;
    page.drawText("X", {
      x: p.x + 3,
      y: y(p.top) + 0.5,
      size: 7.5,
      font: fontBold,
      color,
    });
  };

  // ============================================================
  // COORDENADAS — Nova_ficha_02.pdf (template oficial atualizado)
  // Rótulos permanecem intactos no template. Valores dinâmicos
  // renderizados em vermelho, dentro dos limites físicos das caixas.
  // ============================================================

  // Dados do Evento — valor inline após ":"
  drawBox(data.tematica, 78, 573, 118, 132, { size: 9 });
  drawBox(data.municipioAtuacao, 137, 573, 134, 148, { size: 9 });

  // Dados Pessoais
  drawBox(data.nomeCompleto, 110, 573, 163, 177, { size: 9 });
  // Nome de Identificação / CPF / PIS-PASEP — célula alta (h≈34) com rótulo
  // no topo. Valores são impressos na linha inferior, iniciando exatamente
  // abaixo do rótulo (alinhados à esquerda da caixa).
  drawBox(data.nomeIdentificacao, 27, 213, 200, 213, { size: 8 });
  drawBox(data.cpf, 213, 305, 200, 213, { size: 8, align: "center" });
  drawBox(data.pisPasep, 305, 419, 200, 213, { size: 8, align: "center" });
  check(`estado:${data.estadoCivil}`);

  // RG / Órgão / UF — concatenado
  const rgLine = [data.rgNumero, data.rgOrgao, data.rgUf].filter(Boolean).join("/");
  drawBox(rgLine, 27, 263, 224, 235, { size: 8 });
  check(`etnia:${data.etnia}`);

  // Nome mãe / pai
  drawBox(data.nomeMae, 27, 295, 246, 257, { size: 8 });
  if (data.nomePai) drawBox(data.nomePai, 295, 572, 246, 257, { size: 8 });

  // Data / Naturalidade / Sexo
  drawBox(fmtDateBR(data.dataNascimento), 27, 213, 272, 284, { size: 8, align: "center" });
  drawBox(data.naturalidade, 213, 390, 272, 284, { size: 8, align: "center" });
  check(`sexo:${data.sexo}`);

  // Contato
  drawBox(data.emailPessoal, 102, 308, 285, 299, { size: 8 });
  drawBox(data.telefone, 357, 573, 285, 299, { size: 8, align: "center" });
  const nomeContatoLabel = data.tipoVinculo
    ? `${data.nomeContatoEmergencia} (${data.tipoVinculo})`
    : data.nomeContatoEmergencia;
  // Nome do Contato / Telefone do Contato — célula alta (h≈26). Mesmo padrão
  // do "Nome de identificação": valor na linha inferior, alinhado à esquerda,
  // iniciando abaixo do rótulo.
  drawBox(nomeContatoLabel, 27, 213, 328, 340, { size: 8 });
  drawBox(data.telefoneContatoEmergencia, 213, 572, 328, 340, { size: 8, align: "center" });

  // Dados Funcionais — valores posicionados ABAIXO do rótulo (spec)
  drawBox(data.orgaoOrigem, 27, 224, 369, 381, { size: 9 });
  drawBox(data.cargo, 224, 398, 369, 381, { size: 9 });
  if (data.emailInstitucional)
    drawBox(data.emailInstitucional, 398, 572, 369, 381, { size: 8.5 });

  // Lotação e Cidade de Lotação — inline após os dois pontos (caixa baixa)
  drawBox(data.lotacaoOrigem, 124, 300, 384, 396, { size: 8 });
  drawBox(data.cidadeLotacao, 391, 573, 384, 396, { size: 8 });

  // Endereço
  drawBox(data.cep, 47, 132, 413, 427, { size: 8, align: "center" });
  drawBox(data.rua, 197, 421, 413, 427, { size: 8 });
  drawBox(data.numero, 439, 573, 413, 427, { size: 8, align: "center" });
  drawBox(data.bairro, 65, 214, 429, 443, { size: 8 });
  drawBox(data.cidadeUf, 265, 392, 429, 443, { size: 8, align: "center" });
  if (data.complemento) drawBox(data.complemento, 464, 573, 429, 443, { size: 8 });

  // Dados Acadêmicos — todos abaixo do rótulo
  drawBox(data.escolaridade, 30, 154, 475, 488, { size: 8.5 });
  drawBox(data.curso, 156, 294, 475, 488, { size: 8 });
  drawBox(data.instituicao, 298, 421, 475, 488, { size: 8 });
  drawBox(data.anoConclusao, 425, 573, 475, 488, { size: 9, align: "center" });

  // Auxílios — cobrir "R$ 0,00" impresso no template e imprimir valor
  page.drawRectangle({
    x: 111,
    y: PAGE_H - 515,
    width: 178,
    height: 12,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x: 378,
    y: PAGE_H - 515,
    width: 178,
    height: 12,
    color: rgb(1, 1, 1),
  });
  const auxAlim =
    data.recebeAuxAlimentacao === "NÃO" ? "R$ 0,00" : data.valorAuxAlimentacao || "R$ 0,00";
  const auxTransp =
    data.recebeAuxTransporte === "NÃO" ? "R$ 0,00" : data.valorAuxTransporte || "R$ 0,00";
  drawBox(auxAlim, 113, 288, 503, 515, { size: 8.5, bold: true });
  drawBox(auxTransp, 380, 555, 503, 515, { size: 8.5, bold: true });

  // Dados Bancários — layout conforme "Ficha_de_Inscricao OKAY.pdf":
  //   BANCO / AGÊNCIA / DV: valores na LINHA INFERIOR do cabeçalho
  //   (célula de altura ≈27pt, rótulo no topo, valor abaixo).
  //   CONTA CORRENTE / DV / OPERAÇÃO: valores INLINE, na mesma linha do
  //   rótulo, pois a linha inferior contém o aviso "NÃO PODE SER CONJUNTA…".
  drawBox(data.banco, 27, 185, 557, 570, { size: 8 });
  drawBox(data.agencia, 189, 245, 557, 570, { size: 8 });
  if (data.agenciaDv) drawBox(data.agenciaDv, 255, 294, 557, 570, { size: 8 });
  drawBox(data.contaCorrente, 366, 395, 544, 557, { size: 8 });
  drawBox(data.contaDv, 420, 431, 544, 557, { size: 8 });
  if (data.tipoOperacao) {
    drawBox(data.tipoOperacao, 478, 572, 544, 557, { size: 8 });
  }

  // Aeroporto — apenas quando aéreo, abaixo do texto "dispensa o preenchimento."
  if (data.tipoDeslocamento === "AÉREO" && data.aeroportoEmbarque) {
    drawBox(data.aeroportoEmbarque, 27, 572, 600, 613, { size: 9 });
  }

  // Assinatura — valores rentes às linhas de preenchimento, como se
  // preenchidos à mão sobre a linha. A linha horizontal do template
  // fica em ~y=746; centralizamos o texto verticalmente sobre ela.
  const now = new Date();
  const dia = String(now.getDate()).padStart(2, "0");
  const mes = MESES[now.getMonth()];
  const ano = String(now.getFullYear()).slice(-2);
  drawBox(data.assinaturaCidadeUf, 341, 434, 735, 746, { size: 8, align: "center" });
  drawBox(dia, 436, 452, 735, 746, { size: 9, align: "center" });
  drawBox(mes, 464, 547, 735, 746, { size: 9, align: "center" });
  drawBox(ano, 555, 568, 735, 746, { size: 9, align: "center" });

  // Linha auxiliar que originalmente ficava na página 2 do template.
  // Impressa em preto (mesma cor dos demais dados) para preservar o
  // significado do documento sem estourar para uma segunda página.
  page.drawText("OU CONFORME DOCUMENTO DE IDENTIDADE (NÃO RUBRICAR)", {
    x: 178,
    y: PAGE_H - 798,
    size: 9,
    font: fontBold,
    color,
  });

  return await pdf.save();
}