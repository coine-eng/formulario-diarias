import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateAsset from "@/assets/ficha_template.pdf.asset.json";
import type { FormValues } from "./form-schema";

const PAGE_H = 842.04;
const MIN_SIZE = 5.2;
const PAD = 3;

// Position of each open-paren "(" from PDF (top-based coords).
const CHECK: Record<string, { x: number; top: number }> = {
  "estado:SOLTEIRO": { x: 484, top: 183 },
  "estado:CASADO": { x: 534, top: 183 },
  "estado:DIVORCIADO": { x: 455, top: 194 },
  "estado:SEPARADO": { x: 513, top: 194 },
  "estado:VIÚVO": { x: 423, top: 204 },
  "etnia:BRANCA": { x: 321, top: 217 },
  "etnia:PRETA": { x: 373, top: 217 },
  "etnia:PARDA": { x: 415, top: 217 },
  "etnia:AMARELA": { x: 458, top: 217 },
  "etnia:INDÍGENA": { x: 513, top: 217 },
  "sexo:FEMININO": { x: 421, top: 261 },
  "sexo:MASCULINO": { x: 494, top: 261 },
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
      x: p.x + 2.5,
      y: y(p.top) + 0.5,
      size: 8,
      font: fontBold,
      color,
    });
  };

  // Evento
  drawBox(data.tematica, 75, 573, 119, 134, { size: 9 });
  drawBox(data.municipioAtuacao, 110, 573, 134, 149, { size: 9 });

  // Pessoais
  drawBox(data.nomeCompleto, 95, 573, 163, 178, { size: 9 });
  drawBox(data.nomeIdentificacao, 30, 213, 192, 214, { size: 8, align: "center" });
  drawBox(data.cpf, 213, 292, 192, 214, { size: 8, align: "center" });
  drawBox(data.pisPasep, 292, 390, 192, 214, { size: 8, align: "center" });
  check(`estado:${data.estadoCivil}`);

  drawBox(data.identidadeOrgaoUf, 145, 292, 221, 236, { size: 8, align: "center" });
  check(`etnia:${data.etnia}`);

  drawBox(data.nomeMae, 95, 292, 245, 258, { size: 8 });
  if (data.nomePai) drawBox(data.nomePai, 365, 573, 245, 258, { size: 8 });

  drawBox(fmtDateBR(data.dataNascimento), 115, 213, 264, 274, { size: 8, align: "center" });
  drawBox(data.naturalidade, 275, 390, 264, 274, { size: 8, align: "center" });
  check(`sexo:${data.sexo}`);

  drawBox(data.emailPessoal, 92, 292, 280, 289, { size: 8 });
  drawBox(data.telefone, 345, 573, 280, 289, { size: 8, align: "center" });

  // Contato emergência
  drawBox(data.nomeContatoEmergencia, 95, 292, 315, 330, { size: 7.5 });
  drawBox(data.telefoneContatoEmergencia, 300, 573, 315, 330, { size: 8, align: "center" });

  // Funcionais
  drawBox(data.orgaoOrigem, 30, 213, 356, 366, { size: 7.5 });
  drawBox(data.cargo, 227, 390, 356, 366, { size: 7.5 });
  if (data.emailInstitucional)
    drawBox(data.emailInstitucional, 404, 573, 356, 366, { size: 7.5 });

  drawBox(data.lotacaoOrigem, 30, 292, 374, 383, { size: 7.5 });
  drawBox(data.cidadeLotacao, 400, 573, 374, 383, { size: 7.5, align: "center" });

  // Endereço
  drawBox(data.cep, 50, 128, 404, 414, { size: 8, align: "center" });
  drawBox(data.rua, 190, 420, 404, 414, { size: 7.5 });
  drawBox(data.numero, 435, 573, 404, 414, { size: 7.5, align: "center" });

  drawBox(data.bairro, 65, 213, 421, 431, { size: 7.5 });
  drawBox(data.cidadeUf, 265, 390, 421, 431, { size: 7.5, align: "center" });
  if (data.complemento) drawBox(data.complemento, 465, 573, 421, 431, { size: 7.5 });

  // Acadêmicos
  drawBox(data.escolaridade, 30, 151, 458, 472, { size: 8 });
  drawBox(data.curso, 155, 292, 458, 472, { size: 7.5 });
  drawBox(data.instituicao, 296, 420, 458, 472, { size: 7.5 });
  drawBox(data.anoConclusao, 423, 573, 458, 472, { size: 8, align: "center" });

  // Auxílios — sobrescrever "R$ 0,00" existente
  page.drawRectangle({
    x: 108,
    y: PAGE_H - 493,
    width: 68,
    height: 10,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x: 375,
    y: PAGE_H - 493,
    width: 68,
    height: 10,
    color: rgb(1, 1, 1),
  });
  const auxAlim =
    data.recebeAuxAlimentacao === "NÃO" ? "R$ 0,00" : data.valorAuxAlimentacao || "R$ 0,00";
  const auxTransp =
    data.recebeAuxTransporte === "NÃO" ? "R$ 0,00" : data.valorAuxTransporte || "R$ 0,00";
  drawBox(auxAlim, 110, 178, 483, 493, {
    size: 7.2,
    bold: true,
    align: "center",
  });
  drawBox(auxTransp, 377, 445, 483, 493, {
    size: 7.2,
    bold: true,
    align: "center",
  });

  // Bancários (segunda linha da célula)
  drawBox(data.banco, 30, 178, 541, 555, { size: 7.5 });
  drawBox(data.agencia, 178, 244, 541, 555, { size: 8, align: "center" });
  drawBox(data.agenciaDv || "", 244, 292, 541, 555, { size: 8, align: "center" });
  drawBox(data.contaCorrente, 292, 420, 541, 555, { size: 8, align: "center" });
  drawBox(data.contaDv, 420, 463, 541, 555, { size: 8, align: "center" });

  // Aeroporto
  drawBox(data.aeroportoEmbarque || "", 30, 573, 580, 594, { size: 8.5 });

  // Assinatura — Cidade, dia, mês, ano
  const now = new Date();
  const dia = String(now.getDate()).padStart(2, "0");
  const mes = MESES[now.getMonth()];
  const ano = String(now.getFullYear()).slice(-2);
  draw(data.assinaturaCidadeUf, 350, 704, { maxWidth: 88, size: 6.4, align: "center" });
  draw(dia, 444, 704, { maxWidth: 18, size: 6.4, align: "center" });
  draw(mes, 470, 704, { maxWidth: 74, size: 6.4, align: "center" });
  draw(ano, 555, 704, { maxWidth: 18, size: 6.4, align: "center" });

  return await pdf.save();
}