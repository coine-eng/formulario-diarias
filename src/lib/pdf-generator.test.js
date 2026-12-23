import { afterEach, expect, spyOn, test } from "bun:test";
import { PDFDocument, PDFPage } from "pdf-lib";
import { generateFichaPdf } from "./pdf-generator";

afterEach(() => {
  // Restore both fetch and rendering spies between independent cases.
  globalThis.fetch = originalFetch;
});

const originalFetch = globalThis.fetch;

async function render(agenciaDv, contaDv, extra = {}) {
  const template = await PDFDocument.create();
  template.addPage([595.32, 842.04]);
  const bytes = await template.save();
  globalThis.fetch = async () => new Response(bytes);
  const draw = spyOn(PDFPage.prototype, "drawText");
  const rect = spyOn(PDFPage.prototype, "drawRectangle");
  try {
    const output = await generateFichaPdf({
      banco: "001 - Banco do Brasil",
      agencia: "1234",
      agenciaDv,
      contaCorrente: "1234567",
      contaDv,
      escolaridade: "Especialização",
      curso: "Direito",
      instituicao: "Universidade de Brasília",
      anoConclusao: "2020",
      ...extra,
    });
    return {
      calls: draw.mock.calls.map(([text, options]) => ({ text, ...options })),
      rects: rect.mock.calls.map(([options]) => options),
      pages: (await PDFDocument.load(output)).getPageCount(),
    };
  } finally {
    draw.mockRestore();
    rect.mockRestore();
  }
}

// "Sem" e "DV" empilhados e centralizados entre "DV:" e "OPERAÇÃO".
function expectStackedContaDv(calls) {
  const sem = calls.find((call) => call.text === "Sem");
  const dv = calls.find((call) => call.text === "DV");
  expect(sem).toBeDefined();
  expect(dv).toBeDefined();
  for (const call of [sem, dv]) {
    const width = call.font.widthOfTextAtSize(call.text, call.size);
    expect(call.x).toBeGreaterThanOrEqual(461);
    expect(call.x + width).toBeLessThanOrEqual(476.5);
    expect(call.x + width / 2).toBeCloseTo(468.75);
    expect(call.size).toBeGreaterThan(4);
  }
  expect(sem.y).toBeGreaterThan(dv.y);
  // acima do aviso "Atenção! NÃO PODE SER CONJUNTA..." (topo em 550.7)
  expect(842.04 - dv.y).toBeLessThan(550);
}

function expectInside(call, left, right, baseline = 560) {
  expect(call).toBeDefined();
  expect(call.x).toBe(left);
  expect(call.y).toBeCloseTo(842.04 - baseline);
  expect(call.x + call.font.widthOfTextAtSize(call.text, call.size)).toBeLessThanOrEqual(right);
}

test("DV da agência vazio imprime Sem DV na caixa da agência", async () => {
  const { calls, pages } = await render("", "7");
  expectInside(calls.find((call) => call.text === "Sem DV"), 254, 298);
  expect(calls.some((call) => call.text === "7")).toBe(true);
  expect(calls.filter((call) => call.text === "Sem DV")).toHaveLength(1);
  expect(pages).toBe(1);
});

test("DV da conta vazio imprime Sem DV sem invadir a operação", async () => {
  const { calls } = await render("0", "");
  expectStackedContaDv(calls);
  expect(calls.some((call) => call.text === "1234-0")).toBe(true);
  expect(calls.some((call) => call.text === "Sem DV")).toBe(false);
});

test("ambos os DVs vazios imprimem Sem DV em suas próprias caixas", async () => {
  const { calls } = await render("", "");
  const missing = calls.filter((call) => call.text === "Sem DV");
  expect(missing).toHaveLength(1);
  expectInside(missing[0], 254, 298);
  expectStackedContaDv(calls);
  expect(calls.some((call) => call.text === "1234")).toBe(true);
});

test("DVs preenchidos preservam os dígitos sem imprimir Sem DV", async () => {
  const { calls } = await render("0", "7");
  expect(calls.some((call) => call.text === "1234-0")).toBe(true);
  expect(calls.some((call) => call.text === "7" && call.x === 463)).toBe(true);
  expect(calls.some((call) => call.text === "Sem DV")).toBe(false);
  expect(calls.some((call) => call.text === "Sem")).toBe(false);
});

test("dados acadêmicos ficam abaixo do rótulo, alinhados à esquerda da célula", async () => {
  const { calls } = await render("0", "7");
  expectInside(calls.find((call) => call.text === "Especialização"), 28.4, 150, 477);
  expectInside(calls.find((call) => call.text === "Direito"), 154.6, 291, 477);
  expectInside(calls.find((call) => call.text === "Universidade de Brasília"), 296.5, 407, 477);
  expectInside(calls.find((call) => call.text === "2020"), 412.7, 570, 477);
});

for (const [field, value, left, right, baseline] of [
  ["nomeIdentificacao", "Silveira", 28.4, 213, 201.5],
  ["cpf", "011.583.204-18", 216.5, 306, 201.5],
  ["pisPasep", "11-1.11111.111", 308.9, 410, 201.5],
  ["naturalidade", "Abatiá/PR", 216.5, 390, 272.5],
  ["nomeContatoEmergencia", "Maria Silveira", 28.4, 213, 328],
]) {
  test(`${field} fica abaixo do título, alinhado à esquerda e dentro da caixa`, async () => {
    const { calls } = await render("0", "7", { [field]: value });
    const call = calls.find((call) => call.text === value);
    expectInside(call, left, right, baseline);
    expect(call.size).toBe(8);
  });
}

test("nome do contato preserva o parentesco na segunda linha da caixa", async () => {
  const { calls } = await render("0", "7", {
    nomeContatoEmergencia: "Maria Aparecida Silveira",
    tipoVinculo: "Irmã",
  });
  expectInside(calls.find((call) => call.text === "Maria Aparecida Silveira (Irmã)"), 28.4, 213, 328);
});

// O modelo traz "(X) PARDA" fixo: o X é coberto e só a etnia escolhida é marcada.
function expectPardaMasked(rects) {
  expect(rects).toHaveLength(1);
  const [mask] = rects;
  expect(mask.color).toMatchObject({ red: 1, green: 1, blue: 1 });
  // cobre o X fixo sem tocar nos parênteses (415.06–417.79 e 422.5–425.2)
  expect(mask.x).toBeGreaterThanOrEqual(417.79);
  expect(mask.x + mask.width).toBeLessThanOrEqual(422.5);
}

test("etnia diferente de parda cobre o X fixo e marca só a escolhida", async () => {
  const { calls, rects } = await render("0", "7", { etnia: "BRANCA" });
  expectPardaMasked(rects);
  const marks = calls.filter((call) => call.text === "X");
  expect(marks).toHaveLength(1);
  expect(marks[0].x).toBeCloseTo(324.9);
});

test("etnia parda marca o X entre os parênteses de PARDA", async () => {
  const { calls, rects } = await render("0", "7", { etnia: "PARDA" });
  expectPardaMasked(rects);
  const marks = calls.filter((call) => call.text === "X");
  expect(marks).toHaveLength(1);
  const width = marks[0].font.widthOfTextAtSize("X", marks[0].size);
  expect(marks[0].x + width / 2).toBeCloseTo(420.15, 0);
});

test("sem etnia informada nenhuma opção fica marcada", async () => {
  const { calls, rects } = await render("0", "7");
  expectPardaMasked(rects);
  expect(calls.some((call) => call.text === "X")).toBe(false);
});
