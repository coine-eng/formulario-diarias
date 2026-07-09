import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateAsset from "@/assets/ficha_template.pdf.asset.json";
import type { FormValues } from "./form-schema";

const PAGE_H = 842.04;
const MIN_SIZE = 5.2;
const PAD = 3;

// Position of each open-paren "(" from new template (top-based coords).
// Derived via pdfplumber word extraction on nova_ficha.pdf.
const CHECK: Record<string, { x: number; top: number }> = {
  "estado:SOLTEIRO":   { x: 522, top: 183 },
  "estado:CASADO":     { x: 470, top: 194 },
  "estado:DIVORCIADO": { x: 511, top: 194 },
  "estado:SEPARADO":   { x: 468, top: 205 },
  "estado:VIÚVO":      { x: 525, top: 205 },
  "etnia:BRANCA":      { x: 319, top: 217 },
  "etnia:PRETA":       { x: 371, top: 217 },
  "etnia:PARDA":       { x: 415, top: 217 },
  "etnia:AMARELA":     { x: 460, top: 217 },
  "etnia:INDÍGENA":    { x: 517, top: 217 },
  "sexo:FEMININO":     { x: 420, top: 261 },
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
  const page = pdf.getPages()[0];
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const color = rgb(0.05, 0.1, 0.35);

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

    const boxHeight = bottom - top;
    const baselineFromTop = top + (boxHeight + size) / 2 - 1.2;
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
  // COORDENADAS RECALCULADAS PARA nova_ficha.pdf
  // Cada célula abaixo corresponde a um campo do template oficial.
  // Baseline vertical centrado; auto-fit reduz fonte se necessário.
  // ============================================================

  // Evento
  drawBox(data.tematica, 75, 573, 120, 136, { size: 9 });
  drawBox(data.municipioAtuacao, 137, 573, 137, 152, { size: 9 });

  // Pessoais — Nome completo
  drawBox(data.nomeCompleto, 108, 573, 166, 181, { size: 9 });

  // Linha: Nome ident / CPF / PIS / (Estado civil ocupa a coluna à direita com checkboxes)
  drawBox(data.nomeIdentificacao, 138, 214, 181, 195, { size: 7.5 });
  drawBox(data.cpf, 236, 308, 181, 195, { size: 7.5, align: "center" });
  drawBox(data.pisPasep, 355, 458, 181, 195, { size: 7.5, align: "center" });
  check(`estado:${data.estadoCivil}`);

  // RG / Órgão / UF — concatenado
  const rgLine = [data.rgNumero, data.rgOrgao, data.rgUf].filter(Boolean).join("/");
  drawBox(rgLine, 145, 266, 216, 236, { size: 7.5, align: "center" });
  check(`etnia:${data.etnia}`);

  // Nome da mãe / Nome do pai
  drawBox(data.nomeMae, 94, 298, 238, 258, { size: 7.5 });
  if (data.nomePai) drawBox(data.nomePai, 359, 573, 238, 258, { size: 7.5 });

  // Data / Naturalidade / Sexo
  drawBox(fmtDateBR(data.dataNascimento), 125, 216, 260, 276, { size: 7.5, align: "center" });
  drawBox(data.naturalidade, 285, 394, 260, 276, { size: 7.5, align: "center" });
  check(`sexo:${data.sexo}`);

  // Email / Telefone
  drawBox(data.emailPessoal, 99, 308, 277, 291, { size: 7.5 });
  drawBox(data.telefone, 355, 573, 277, 291, { size: 7.5, align: "center" });

  // Contato emergência
  drawBox(data.nomeContatoEmergencia, 115, 216, 305, 330, { size: 7.5 });
  drawBox(data.telefoneContatoEmergencia, 320, 573, 305, 330, { size: 7.5, align: "center" });

  // Funcionais
  drawBox(data.orgaoOrigem, 30, 226, 347, 368, { size: 7.5 });
  drawBox(data.cargo, 226, 404, 347, 368, { size: 7.5 });
  if (data.emailInstitucional)
    drawBox(data.emailInstitucional, 404, 573, 347, 368, { size: 7.5 });

  drawBox(data.lotacaoOrigem, 30, 300, 369, 385, { size: 7.5 });
  drawBox(data.cidadeLotacao, 389, 573, 369, 385, { size: 7.5, align: "center" });

  // Endereço
  drawBox(data.cep, 47, 132, 400, 416, { size: 7.5, align: "center" });
  drawBox(data.rua, 194, 462, 400, 416, { size: 7.5 });
  drawBox(data.numero, 476, 573, 400, 416, { size: 7.5, align: "center" });

  drawBox(data.bairro, 62, 216, 417, 433, { size: 7.5 });
  drawBox(data.cidadeUf, 265, 394, 417, 433, { size: 7.5, align: "center" });
  if (data.complemento) drawBox(data.complemento, 464, 573, 417, 433, { size: 7.5 });

  // Acadêmicos
  drawBox(data.escolaridade, 94, 154, 448, 468, { size: 8 });
  drawBox(data.curso, 186, 296, 448, 468, { size: 7.5 });
  drawBox(data.instituicao, 352, 462, 448, 468, { size: 7.5 });
  drawBox(data.anoConclusao, 500, 573, 448, 468, { size: 8, align: "center" });

  // Auxílios — sobrescrever quaisquer "R$ 0,00" existentes na área e desenhar valor
  page.drawRectangle({
    x: 108,
    y: PAGE_H - 500,
    width: 180,
    height: 12,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x: 375,
    y: PAGE_H - 500,
    width: 180,
    height: 12,
    color: rgb(1, 1, 1),
  });
  const auxAlim =
    data.recebeAuxAlimentacao === "NÃO" ? "R$ 0,00" : data.valorAuxAlimentacao || "R$ 0,00";
  const auxTransp =
    data.recebeAuxTransporte === "NÃO" ? "R$ 0,00" : data.valorAuxTransporte || "R$ 0,00";
  drawBox(auxAlim, 111, 288, 488, 500, { size: 7.5, bold: true, align: "left" });
  drawBox(auxTransp, 378, 555, 488, 500, { size: 7.5, bold: true, align: "left" });

  // Bancários
  drawBox(data.banco, 148, 188, 529, 543, { size: 7.5 });
  drawBox(data.agencia, 227, 251, 529, 543, { size: 7.5, align: "center" });
  drawBox(data.agenciaDv || "", 265, 296, 529, 543, { size: 7.5, align: "center" });
  drawBox(data.contaCorrente, 378, 390, 529, 543, { size: 7.5, align: "center" });
  drawBox(data.contaDv, 404, 458, 529, 543, { size: 7.5, align: "center" });
  if (data.usaTipoOperacao && data.tipoOperacao) {
    // Impresso à direita do DV da conta corrente — segunda linha da célula
    drawBox(`Op.: ${data.tipoOperacao}`, 148, 555, 542, 555, {
      size: 6.8,
      bold: true,
    });
  }

  // Aeroporto — apenas quando aéreo
  if (data.tipoDeslocamento === "AÉREO" && data.aeroportoEmbarque) {
    drawBox(data.aeroportoEmbarque, 30, 573, 575, 594, { size: 8 });
  }

  // Assinatura
  const now = new Date();
  const dia = String(now.getDate()).padStart(2, "0");
  const mes = MESES[now.getMonth()];
  const ano = String(now.getFullYear()).slice(-2);
  draw(data.assinaturaCidadeUf, 175, 703, { maxWidth: 155, size: 8, align: "center" });
  draw(dia, 340, 703, { maxWidth: 22, size: 8, align: "center" });
  draw(mes, 380, 703, { maxWidth: 140, size: 8, align: "center" });
  draw(ano, 545, 703, { maxWidth: 22, size: 8, align: "center" });

  return await pdf.save();
}