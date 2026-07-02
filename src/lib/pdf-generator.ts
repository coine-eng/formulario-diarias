import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateAsset from "@/assets/ficha_template.pdf.asset.json";
import type { FormValues } from "./form-schema";

const PAGE_H = 842.04;
const MIN_SIZE = 7;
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
  draw(data.tematica, 75, 132, { maxWidth: 490, size: 10 });
  draw(data.municipioAtuacao, 110, 147, { maxWidth: 455, size: 10 });

  // Pessoais
  draw(data.nomeCompleto, 95, 176, { maxWidth: 470, size: 10 });
  draw(data.nomeIdentificacao, 30, 197, { maxWidth: 175, size: 9 });
  draw(data.cpf, 217, 197, { maxWidth: 85, size: 9, align: "center" });
  draw(data.pisPasep, 309, 197, { maxWidth: 110, size: 9, align: "center" });
  check(`estado:${data.estadoCivil}`);

  draw(data.identidadeOrgaoUf, 145, 226, { maxWidth: 115, size: 9 });
  check(`etnia:${data.etnia}`);

  draw(data.nomeMae, 95, 252, { maxWidth: 200, size: 9 });
  if (data.nomePai) draw(data.nomePai, 365, 252, { maxWidth: 200, size: 9 });

  draw(fmtDateBR(data.dataNascimento), 115, 270, { maxWidth: 95, size: 9, align: "center" });
  draw(data.naturalidade, 275, 270, { maxWidth: 115, size: 9 });
  check(`sexo:${data.sexo}`);

  draw(data.emailPessoal, 92, 287, { maxWidth: 210, size: 9 });
  draw(data.telefone, 345, 287, { maxWidth: 220, size: 9 });

  // Contato emergência
  draw(data.nomeContatoEmergencia, 95, 322, { maxWidth: 115, size: 9 });
  draw(data.telefoneContatoEmergencia, 300, 322, { maxWidth: 260, size: 9 });

  // Funcionais
  draw(data.orgaoOrigem, 30, 364, { maxWidth: 190, size: 9 });
  draw(data.cargo, 227, 364, { maxWidth: 170, size: 9 });
  if (data.emailInstitucional)
    draw(data.emailInstitucional, 404, 364, { maxWidth: 160, size: 9 });

  draw(data.lotacaoOrigem, 30, 380, { maxWidth: 265, size: 9 });
  draw(data.cidadeLotacao, 400, 380, { maxWidth: 165, size: 9 });

  // Endereço
  draw(data.cep, 50, 410, { maxWidth: 75, size: 9, align: "center" });
  draw(data.rua, 190, 410, { maxWidth: 225, size: 9 });
  draw(data.numero, 435, 410, { maxWidth: 130, size: 9 });

  draw(data.bairro, 65, 427, { maxWidth: 145, size: 9 });
  draw(data.cidadeUf, 265, 427, { maxWidth: 125, size: 9 });
  if (data.complemento) draw(data.complemento, 465, 427, { maxWidth: 100, size: 9 });

  // Acadêmicos
  draw(data.escolaridade, 30, 461, { maxWidth: 120, size: 9 });
  draw(data.curso, 155, 461, { maxWidth: 135, size: 9 });
  draw(data.instituicao, 296, 461, { maxWidth: 120, size: 9 });
  draw(data.anoConclusao, 423, 461, { maxWidth: 100, size: 9, align: "center" });

  // Auxílios — sobrescrever "R$ 0,00" existente
  page.drawRectangle({
    x: 95,
    y: y(498) - 2,
    width: 60,
    height: 12,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x: 362,
    y: y(498) - 2,
    width: 60,
    height: 12,
    color: rgb(1, 1, 1),
  });
  draw(`R$: ${data.valorAuxAlimentacao.replace("R$ ", "")}`, 95, 498, {
    size: 9,
    maxWidth: 60,
    bold: true,
  });
  draw(`R$: ${data.valorAuxTransporte.replace("R$ ", "")}`, 362, 498, {
    size: 9,
    maxWidth: 60,
    bold: true,
  });

  // Bancários (segunda linha da célula)
  draw(data.banco, 30, 543, { maxWidth: 155, size: 9 });
  draw(data.agencia, 189, 543, { maxWidth: 55, size: 9, align: "center" });
  draw(data.agenciaDv || "", 250, 543, { maxWidth: 45, size: 9, align: "center" });
  draw(data.contaCorrente, 300, 543, { maxWidth: 115, size: 9, align: "center" });
  draw(data.contaDv, 421, 543, { maxWidth: 40, size: 9, align: "center" });

  // Aeroporto
  draw(data.aeroportoEmbarque || "", 30, 585, { maxWidth: 535, size: 10 });

  // Assinatura — Cidade, dia, mês, ano
  const now = new Date();
  const dia = String(now.getDate()).padStart(2, "0");
  const mes = MESES[now.getMonth()];
  const ano = String(now.getFullYear()).slice(-2);
  draw(data.assinaturaCidadeUf, 348, 728, { maxWidth: 130, size: 9 });
  draw(dia, 441, 728, { maxWidth: 22, size: 9, align: "center" });
  draw(mes, 468, 728, { maxWidth: 80, size: 9 });
  draw(ano, 555, 728, { maxWidth: 20, size: 9, align: "center" });

  return await pdf.save();
}