import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateAsset from "@/assets/ficha_template.pdf.asset.json";
import type { FormValues } from "./form-schema";

const PAGE_H = 842.04;
const MIN_SIZE = 5.5;

// Coordenadas de checkbox medidas no template oficial
// (Ficha_de_Inscricao_atualizada-2.pdf). x = xMin do "(",
// baselineY = yMax do glifo da linha do rótulo.
const CHECK: Record<string, { x: number; baselineY: number }> = {
  "estado:SOLTEIRO":   { x: 472.9, baselineY: 190.7 },
  "estado:CASADO":     { x: 524.5, baselineY: 190.7 },
  "estado:DIVORCIADO": { x: 412.7, baselineY: 201.9 },
  "estado:SEPARADO":   { x: 472.8, baselineY: 201.9 },
  "estado:VIÚVO":      { x: 529.9, baselineY: 201.9 },
  "etnia:BRANCA":      { x: 322.9, baselineY: 218.2 },
  "etnia:PRETA":       { x: 372.9, baselineY: 218.2 },
  "etnia:PARDA":       { x: 415.5, baselineY: 218.2 },
  "etnia:AMARELA":     { x: 460.7, baselineY: 218.2 },
  "etnia:INDÍGENA":    { x: 517.2, baselineY: 218.2 },
  "sexo:FEMININO":     { x: 420.6, baselineY: 262.6 },
  "sexo:MASCULINO":    { x: 494.3, baselineY: 262.6 },
};

const MESES = [
  "janeiro","fevereiro","março","abril","maio","junho",
  "julho","agosto","setembro","outubro","novembro","dezembro",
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
  // Garantia: exportar em uma única página (o novo template já é 1p).
  while (pdf.getPageCount() > 1) pdf.removePage(1);
  const page = pdf.getPages()[0];
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const color = rgb(0, 0, 0);

  /**
   * Renderiza um valor INLINE, imediatamente após o ":" do rótulo,
   * sobre a linha de preenchimento. Aplica auto-shrink se o texto
   * ultrapassar o limite direito do campo (jamais transborda).
   *
   * @param x         início do valor (pts, coord PDF)
   * @param maxX      limite direito do campo
   * @param baselineY yMax do rótulo (baseline do glifo, em coord top-down)
   */
  const drawInline = (
    text: string | undefined | null,
    x: number,
    maxX: number,
    baselineY: number,
    opts: { size?: number; minSize?: number; bold?: boolean; align?: "left" | "center" } = {},
  ) => {
    if (text == null) return;
    const t = String(text).trim();
    if (!t) return;
    const useFont = opts.bold ? fontBold : font;
    const maxSize = opts.size ?? 9;
    const minSize = opts.minSize ?? MIN_SIZE;
    const available = Math.max(8, maxX - x - 2);
    let size = maxSize;
    while (size > minSize && useFont.widthOfTextAtSize(t, size) > available) {
      size -= 0.25;
    }
    if (size < minSize) size = minSize;
    const w = useFont.widthOfTextAtSize(t, size);
    let drawX = x;
    if (opts.align === "center") drawX = x + (available - w) / 2;
    page.drawText(t, {
      x: Math.max(x, drawX),
      y: PAGE_H - baselineY,
      size,
      font: useFont,
      color,
    });
  };

  const check = (key: string) => {
    const p = CHECK[key];
    if (!p) return;
    page.drawText("X", {
      x: p.x + 2,
      y: PAGE_H - p.baselineY,
      size: 8,
      font: fontBold,
      color,
    });
  };

  // ============================================================
  // Coordenadas medidas em Ficha_de_Inscricao_atualizada-2.pdf.
  // Todos os valores são impressos INLINE, logo após ":" do rótulo.
  // ============================================================

  // Dados do Evento
  drawInline(data.tematica, 76, 570, 131.5);
  drawInline(data.municipioAtuacao, 136, 570, 147);

  // Dados Pessoais
  drawInline(data.nomeCompleto, 109, 570, 175.9);
  // Valores na segunda linha, sob a primeira letra de cada rótulo.
  drawInline(data.nomeIdentificacao, 28.4, 213, 201.5, { size: 8 });
  drawInline(data.cpf, 216.5, 306, 201.5, { size: 8 });
  drawInline(data.pisPasep, 308.9, 410, 201.5, { size: 8 });
  check(`estado:${data.estadoCivil}`);

  const rgLine = [data.rgNumero, data.rgOrgao, data.rgUf].filter(Boolean).join("/");
  drawInline(rgLine, 147, 263, 218.4, { size: 8 });
  // O modelo oficial já vem com "(X) PARDA" impresso: cobre apenas o X fixo
  // (entre os parênteses, x 417.8–422.5) para marcar só a opção escolhida.
  page.drawRectangle({
    x: 417.9,
    y: PAGE_H - 218.6,
    width: 4.5,
    height: 9.6,
    color: rgb(1, 1, 1),
  });
  check(`etnia:${data.etnia}`);

  drawInline(data.nomeMae, 96, 296, 240.5, { size: 8 });
  drawInline(data.nomePai, 361, 570, 240.5, { size: 8 });

  drawInline(fmtDateBR(data.dataNascimento), 128, 213, 262.6, { size: 8 });
  drawInline(data.naturalidade, 216.5, 390, 272.5, { size: 8 });
  check(`sexo:${data.sexo}`);

  drawInline(data.emailPessoal, 101, 306, 289.8, { size: 8 });
  drawInline(data.telefone, 356, 570, 289.8, { size: 8 });

  const nomeContatoLabel = data.tipoVinculo
    ? `${data.nomeContatoEmergencia} (${data.tipoVinculo})`
    : data.nomeContatoEmergencia;
  drawInline(nomeContatoLabel, 28.4, 213, 328, { size: 8 });
  drawInline(data.telefoneContatoEmergencia, 321, 570, 318.4, { size: 8 });

  // Dados Funcionais
  drawInline(data.orgaoOrigem, 114, 227, 359.7, { size: 8 });
  // CARGO e E-MAIL INSTITUCIONAL — o rótulo consome quase toda a largura da
  // célula. O valor é impresso na linha imediatamente inferior, dentro da
  // mesma célula (segunda linha da row), evitando invadir colunas vizinhas.
  drawInline(data.cargo, 230, 399, 371, { size: 8 });
  if (data.emailInstitucional)
    drawInline(data.emailInstitucional, 405, 570, 371, { size: 8 });

  drawInline(data.lotacaoOrigem, 123, 297, 386.8, { size: 8 });
  drawInline(data.cidadeLotacao, 391, 570, 386.8, { size: 8 });

  // Endereço
  drawInline(data.cep, 49, 132, 417.4, { size: 8 });
  drawInline(data.rua, 196, 410, 417.4, { size: 8 });
  drawInline(data.numero, 429, 570, 417.4, { size: 8 });
  drawInline(data.bairro, 65, 213, 434.2, { size: 8 });
  drawInline(data.cidadeUf, 267, 391, 434.2, { size: 8 });
  if (data.complemento) drawInline(data.complemento, 466, 570, 434.2, { size: 8 });

  // Dados Acadêmicos — valores na 2ª linha de cada célula (baseline 477),
  // alinhados à esquerda sob a primeira letra do rótulo, como a AGÊNCIA.
  drawInline(data.escolaridade, 28.4, 150, 477, { size: 8 });
  drawInline(data.curso, 154.6, 291, 477, { size: 8 });
  drawInline(data.instituicao, 296.5, 407, 477, { size: 8 });
  drawInline(data.anoConclusao, 412.7, 570, 477, { size: 8 });

  // Auxílios — VALOR MENSAL R$ (baseline y=506)
  const auxAlim =
    data.recebeAuxAlimentacao === "NÃO"
      ? "R$ 0,00"
      : data.valorAuxAlimentacao || "R$ 0,00";
  const auxTransp =
    data.recebeAuxTransporte === "NÃO"
      ? "R$ 0,00"
      : data.valorAuxTransporte || "R$ 0,00";
  drawInline(auxAlim, 115, 285, 506, { size: 9, bold: true });
  drawInline(auxTransp, 381, 560, 506, { size: 9, bold: true });

  // Dados Bancários — inline após ":" na mesma linha (baseline 547.6).
  // BANCO/CÓDIGO e AGÊNCIA ficam na 2ª linha das respectivas células
  // (baseline 560), alinhados à esquerda e dentro dos limites do campo.
  drawInline(data.banco, 29, 186, 560, { size: 8 });
  const agencia = data.agenciaDv ? `${data.agencia}-${data.agenciaDv}` : data.agencia;
  drawInline(agencia, 189, data.agenciaDv ? 298 : 252, 560, { size: 8 });
  if (!data.agenciaDv) drawInline("Sem DV", 254, 298, 560, { size: 8 });
  drawInline(data.contaCorrente, 381, 444, 547.6, { size: 8 });
  if (data.contaDv) {
    drawInline(data.contaDv, 463, 474, 547.6, { size: 8 });
  } else {
    // Espaço estreito entre "DV:" (x 460.8) e "OPERAÇÃO" (x 476.7):
    // "Sem" e "DV" empilhados e centralizados, acima do aviso da linha inferior.
    const dvSize = 5.5;
    const dvCenter = 468.75;
    for (const [word, baselineY] of [["Sem", 542.4], ["DV", 548.4]] as const) {
      page.drawText(word, {
        x: dvCenter - font.widthOfTextAtSize(word, dvSize) / 2,
        y: PAGE_H - baselineY,
        size: dvSize,
        font,
        color,
      });
    }
  }
  if (data.tipoOperacao) drawInline(data.tipoOperacao, 527, 570, 547.6, { size: 8 });

  // Aeroporto (apenas quando AÉREO) — abaixo da linha "dispensa preenchimento."
  if (data.tipoDeslocamento === "AÉREO" && data.aeroportoEmbarque) {
    drawInline(data.aeroportoEmbarque, 27, 570, 602, { size: 9 });
  }

  // Assinatura — data e cidade/UF acima das linhas (baseline 721.0)
  const now = new Date();
  const dia = String(now.getDate()).padStart(2, "0");
  const mes = MESES[now.getMonth()];
  const ano = String(now.getFullYear()).slice(-2);
  drawInline(data.assinaturaCidadeUf, 340, 428, 721.0, { size: 8, align: "center" });
  drawInline(dia, 433, 448, 721.0, { size: 9, align: "center" });
  drawInline(mes, 460, 543, 721.0, { size: 9, align: "center" });
  drawInline(ano, 555, 566, 721.0, { size: 9, align: "center" });

  return await pdf.save();
}