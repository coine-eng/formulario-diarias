import { afterEach, expect, spyOn, test } from "bun:test";
import { PDFDocument, PDFPage } from "pdf-lib";
import { generateFichaPdf } from "./pdf-generator";

afterEach(() => {
  // Restore both fetch and rendering spies between independent cases.
  globalThis.fetch = originalFetch;
});

const originalFetch = globalThis.fetch;

async function render(agenciaDv, contaDv) {
  const template = await PDFDocument.create();
  template.addPage([595.32, 842.04]);
  const bytes = await template.save();
  globalThis.fetch = async () => new Response(bytes);
  const draw = spyOn(PDFPage.prototype, "drawText");
  try {
    const output = await generateFichaPdf({
      banco: "001 - Banco do Brasil",
      agencia: "1234",
      agenciaDv,
      contaCorrente: "1234567",
      contaDv,
    });
    return {
      calls: draw.mock.calls.map(([text, options]) => ({ text, ...options })),
      pages: (await PDFDocument.load(output)).getPageCount(),
    };
  } finally {
    draw.mockRestore();
  }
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
  expectInside(calls.find((call) => call.text === "Sem DV"), 461, 474, 547.6);
  expect(calls.some((call) => call.text === "1234-0")).toBe(true);
  expect(calls.filter((call) => call.text === "Sem DV")).toHaveLength(1);
});

test("ambos os DVs vazios imprimem Sem DV em suas próprias caixas", async () => {
  const { calls } = await render("", "");
  const missing = calls.filter((call) => call.text === "Sem DV");
  expect(missing).toHaveLength(2);
  expectInside(missing.find((call) => call.x === 254), 254, 298);
  expectInside(missing.find((call) => call.x === 461), 461, 474, 547.6);
  expect(calls.some((call) => call.text === "1234")).toBe(true);
});

test("DVs preenchidos preservam os dígitos sem imprimir Sem DV", async () => {
  const { calls } = await render("0", "7");
  expect(calls.some((call) => call.text === "1234-0")).toBe(true);
  expect(calls.some((call) => call.text === "7" && call.x === 463)).toBe(true);
  expect(calls.some((call) => call.text === "Sem DV")).toBe(false);
});