import { z } from "zod";

const onlyLettersRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ' \-]+$/;

export function cleanDigits(v: string) {
  return (v ?? "").replace(/\D+/g, "");
}

export function isValidCPF(cpf: string) {
  const s = cleanDigits(cpf);
  if (s.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(s[i]) * (10 - i);
  let d1 = 11 - (sum % 11);
  if (d1 >= 10) d1 = 0;
  if (d1 !== parseInt(s[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(s[i]) * (11 - i);
  let d2 = 11 - (sum % 11);
  if (d2 >= 10) d2 = 0;
  return d2 === parseInt(s[10]);
}

export function isValidPIS(pis: string) {
  const s = cleanDigits(pis);
  if (s.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(s)) return false;

  const weights = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce(
    (total, weight, index) => total + parseInt(s[index]) * weight,
    0,
  );
  const remainder = sum % 11;
  const digit = remainder < 2 ? 0 : 11 - remainder;
  return digit === parseInt(s[10]);
}

const nomeSchema = z
  .string()
  .trim()
  .min(2, "Informe o nome completo")
  .max(120, "Máximo de 120 caracteres")
  .regex(onlyLettersRegex, "Apenas letras e acentos são permitidos");

const requiredStr = (msg = "Campo obrigatório", max = 120) =>
  z.string().trim().min(1, msg).max(max, `Máximo de ${max} caracteres`);

export const estadoCivilValues = [
  "SOLTEIRO",
  "CASADO",
  "DIVORCIADO",
  "SEPARADO",
  "VIÚVO",
] as const;
export const etniaValues = [
  "BRANCA",
  "PRETA",
  "PARDA",
  "AMARELA",
  "INDÍGENA",
] as const;
export const sexoValues = ["FEMININO", "MASCULINO"] as const;

export const escolaridadeValues = [
  "Ensino Médio",
  "Ensino Técnico",
  "Tecnólogo",
  "Graduação",
  "Especialização",
  "MBA",
  "Mestrado",
  "Doutorado",
  "Pós-Doutorado",
] as const;

export const tipoDeslocamentoValues = ["AÉREO", "TERRESTRE", "MEIO PRÓPRIO"] as const;

export const ufValues = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB",
  "PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
] as const;

export const tipoOperacaoValues = [
  "001 – Conta Corrente",
  "002 – Poupança",
  "003 – Conta de Investimento",
  "013 – Poupança PF",
  "023 – Poupança Ouro",
] as const;

const simNaoSchema = z.enum(["SIM", "NÃO"], {
  message: "Selecione uma opção",
});

const historicoItemSchema = z.object({
  curso: z.string().trim().max(120).optional().or(z.literal("")),
  instituicao: z.string().trim().max(120).optional().or(z.literal("")),
  anoConclusao: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" ||
        (/^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear()),
      `Ano inválido (máximo ${new Date().getFullYear()})`,
    )
    .optional()
    .or(z.literal("")),
});

export const formSchema = z.object({
  // Evento
  tematica: requiredStr("Informe a temática", 160),
  municipioAtuacao: requiredStr("Informe o município de atuação", 120),

  // Pessoais
  nomeCompleto: nomeSchema,
  nomeIdentificacao: requiredStr("Informe o nome de identificação", 60),
  cpf: z
    .string()
    .refine((v) => isValidCPF(v), "CPF inválido"),
  pisPasep: z
    .string()
    .trim()
    .min(1, "Informe o PIS/PASEP")
    .refine((v) => isValidPIS(v), "PIS/PASEP inválido"),
  estadoCivil: z.enum(estadoCivilValues, { message: "Selecione o estado civil" }),
  rgNumero: requiredStr("Informe o número do RG", 20),
  rgOrgao: requiredStr("Informe o órgão expedidor", 20),
  rgUf: z.enum(ufValues, { message: "Selecione a UF" }),
  etnia: z.enum(etniaValues, { message: "Selecione a etnia/raça" }),
  nomeMae: nomeSchema,
  nomePai: z.string().trim().max(120).optional().or(z.literal("")),
  dataNascimento: z
    .string()
    .min(1, "Informe a data de nascimento")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Data inválida")
    .refine((v) => {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return false;
      const today = new Date();
      let age = today.getFullYear() - d.getFullYear();
      const m = today.getMonth() - d.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
      return age >= 18;
    }, "É necessário possuir 18 anos completos para prosseguir.")
    .refine((v) => {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return false;
      const today = new Date();
      let age = today.getFullYear() - d.getFullYear();
      const m = today.getMonth() - d.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
      return age <= 75;
    }, "A data de nascimento não pode ser superior a 75 anos atrás."),
  naturalidade: requiredStr("Informe a naturalidade", 80),
  sexo: z.enum(sexoValues, { message: "Selecione o sexo" }),

  // Contato
  emailPessoal: z.string().trim().email("E-mail inválido"),
  telefone: z
    .string()
    .refine((v) => {
      const d = cleanDigits(v);
      return d.length === 10 || d.length === 11;
    }, "Telefone inválido"),
  nomeContatoEmergencia: nomeSchema,
  tipoVinculo: z.string().trim().max(40).optional().or(z.literal("")),
  telefoneContatoEmergencia: z
    .string()
    .refine((v) => {
      const d = cleanDigits(v);
      return d.length === 10 || d.length === 11;
    }, "Telefone inválido"),

  // Funcionais
  orgaoOrigem: requiredStr("Informe o órgão de origem", 120),
  cargo: requiredStr("Informe o cargo/posto/graduação/função", 120),
  emailInstitucional: z
    .string()
    .trim()
    .max(120, "Máximo de 120 caracteres")
    .refine(
      (v) => v.length === 0 || z.string().email().safeParse(v).success,
      "E-mail inválido",
    )
    .optional()
    .or(z.literal("")),
  lotacaoOrigem: requiredStr("Informe a lotação", 120),
  cidadeLotacao: requiredStr("Informe a cidade de lotação", 80),
  cep: z
    .string()
    .refine((v) => cleanDigits(v).length === 8, "CEP inválido"),
  rua: requiredStr("Informe a rua/avenida", 160),
  numero: z
    .string()
    .trim()
    .min(1, "Nº obrigatório")
    .max(10, "Máximo 10 caracteres")
    .refine(
      (v) => /^(\d+|0|SN|S\/N|s\/n|sn)$/i.test(v.trim()),
      "Use número, 0 ou SN",
    ),
  bairro: requiredStr("Bairro", 80),
  cidadeUf: requiredStr("Cidade/UF", 80),
  complemento: z.string().trim().max(80).optional().or(z.literal("")),

  // Acadêmicos
  escolaridade: z.enum(escolaridadeValues, {
    message: "Selecione a escolaridade",
  }),
  curso: requiredStr("Curso", 80),
  instituicao: requiredStr("Instituição", 80),
  anoConclusao: z
    .string()
    .refine(
      (v) => /^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear(),
      `Ano inválido (máximo ${new Date().getFullYear()})`,
    ),
  historicoAcademico: z.array(historicoItemSchema).length(5),

  // Auxílios
  recebeAuxAlimentacao: simNaoSchema,
  valorAuxAlimentacao: z.string(),
  recebeAuxTransporte: simNaoSchema,
  valorAuxTransporte: z.string(),

  // Bancários
  banco: requiredStr("Banco / Código do banco", 80),
  agencia: z
    .string()
    .refine((v) => /^\d{3,10}$/.test(v), "Agência inválida (apenas números)"),
  agenciaDv: z
    .string()
    .trim()
    .max(2)
    .refine((v) => v === "" || /^\d{1,2}$/.test(v), "DV inválido")
    .optional()
    .or(z.literal("")),
  contaCorrente: z
    .string()
    .refine((v) => /^\d{3,20}$/.test(v), "Conta inválida (apenas números)"),
  contaDv: z
    .string()
    .trim()
    .max(2)
    .refine((v) => v === "" || /^\d{1,2}$/.test(v), "DV inválido"),
  tipoOperacao: z
    .string()
    .trim()
    .max(4)
    .refine((v) => v === "" || /^\d{1,4}$/.test(v), "Apenas números")
    .optional()
    .or(z.literal("")),

  // Deslocamento
  tipoDeslocamento: z.enum(tipoDeslocamentoValues, {
    message: "Selecione o tipo de deslocamento",
  }),
  aeroportoEmbarque: z.string().trim().max(160).optional().or(z.literal("")),

  // Assinatura
  assinaturaCidadeUf: requiredStr("Cidade/UF", 80),
})
  .superRefine((d, ctx) => {
    if (d.recebeAuxAlimentacao === "SIM") {
      const num = Number(String(d.valorAuxAlimentacao).replace(/\D/g, "")) / 100;
      if (!num || num <= 0)
        ctx.addIssue({
          code: "custom",
          path: ["valorAuxAlimentacao"],
          message: "Informe um valor maior que zero",
        });
    }
    if (d.recebeAuxTransporte === "SIM") {
      const num = Number(String(d.valorAuxTransporte).replace(/\D/g, "")) / 100;
      if (!num || num <= 0)
        ctx.addIssue({
          code: "custom",
          path: ["valorAuxTransporte"],
          message: "Informe um valor maior que zero",
        });
    }
    if (d.tipoDeslocamento === "AÉREO" && (!d.aeroportoEmbarque || !d.aeroportoEmbarque.trim())) {
      ctx.addIssue({
        code: "custom",
        path: ["aeroportoEmbarque"],
        message: "Selecione o aeroporto de embarque",
      });
    }
    if (
      d.banco &&
      d.banco.trim().startsWith("104") &&
      (!d.tipoOperacao || !d.tipoOperacao.trim())
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["tipoOperacao"],
        message: "Informe o tipo de operação (obrigatório para a Caixa)",
      });
    }
  });

export type FormValues = z.infer<typeof formSchema>;

export const defaultFormValues: FormValues = {
  tematica: "",
  municipioAtuacao: "",
  nomeCompleto: "",
  nomeIdentificacao: "",
  cpf: "",
  pisPasep: "",
  estadoCivil: "" as unknown as (typeof estadoCivilValues)[number],
  rgNumero: "",
  rgOrgao: "",
  rgUf: "" as unknown as (typeof ufValues)[number],
  etnia: "" as unknown as (typeof etniaValues)[number],
  nomeMae: "",
  nomePai: "",
  dataNascimento: "",
  naturalidade: "",
  sexo: "" as unknown as (typeof sexoValues)[number],
  emailPessoal: "",
  telefone: "",
  nomeContatoEmergencia: "",
  tipoVinculo: "",
  telefoneContatoEmergencia: "",
  orgaoOrigem: "",
  cargo: "",
  emailInstitucional: "",
  lotacaoOrigem: "",
  cidadeLotacao: "",
  cep: "",
  rua: "",
  numero: "",
  bairro: "",
  cidadeUf: "",
  complemento: "",
  escolaridade: "" as unknown as (typeof escolaridadeValues)[number],
  curso: "",
  instituicao: "",
  anoConclusao: "",
  historicoAcademico: [
    { curso: "", instituicao: "", anoConclusao: "" },
    { curso: "", instituicao: "", anoConclusao: "" },
    { curso: "", instituicao: "", anoConclusao: "" },
    { curso: "", instituicao: "", anoConclusao: "" },
    { curso: "", instituicao: "", anoConclusao: "" },
  ],
  recebeAuxAlimentacao: "" as unknown as "SIM",
  valorAuxAlimentacao: "R$ 0,00",
  recebeAuxTransporte: "" as unknown as "SIM",
  valorAuxTransporte: "R$ 0,00",
  banco: "",
  agencia: "",
  agenciaDv: "",
  contaCorrente: "",
  contaDv: "",
  tipoOperacao: "",
  tipoDeslocamento: "" as unknown as (typeof tipoDeslocamentoValues)[number],
  aeroportoEmbarque: "",
  assinaturaCidadeUf: "",
};

export type StepId =
  | "evento"
  | "pessoais"
  | "contato"
  | "funcionais"
  | "academicos"
  | "auxilios"
  | "bancarios"
  | "deslocamento"
  | "revisao";

export const STEPS: {
  id: StepId;
  title: string;
  subtitle: string;
  fields: (keyof FormValues)[];
}[] = [
  {
    id: "evento",
    title: "Dados do Evento",
    subtitle: "Temática e município",
    fields: ["tematica", "municipioAtuacao"],
  },
  {
    id: "pessoais",
    title: "Dados Pessoais",
    subtitle: "Identificação do participante",
    fields: [
      "nomeCompleto",
      "nomeIdentificacao",
      "cpf",
      "pisPasep",
      "estadoCivil",
      "rgNumero",
      "rgOrgao",
      "rgUf",
      "etnia",
      "nomeMae",
      "nomePai",
      "dataNascimento",
      "naturalidade",
      "sexo",
    ],
  },
  {
    id: "contato",
    title: "Contato",
    subtitle: "E-mail, telefone e emergência",
    fields: [
      "emailPessoal",
      "telefone",
      "nomeContatoEmergencia",
      "telefoneContatoEmergencia",
    ],
  },
  {
    id: "funcionais",
    title: "Dados Profissionais",
    subtitle: "Órgão, cargo e endereço funcional",
    fields: [
      "orgaoOrigem",
      "cargo",
      "emailInstitucional",
      "lotacaoOrigem",
      "cidadeLotacao",
      "cep",
      "rua",
      "numero",
      "bairro",
      "cidadeUf",
      "complemento",
    ],
  },
  {
    id: "academicos",
    title: "Dados Acadêmicos",
    subtitle: "Formação",
    fields: ["escolaridade", "curso", "instituicao", "anoConclusao"],
  },
  {
    id: "auxilios",
    title: "Auxílios",
    subtitle: "Alimentação e transporte",
    fields: [
      "recebeAuxAlimentacao",
      "valorAuxAlimentacao",
      "recebeAuxTransporte",
      "valorAuxTransporte",
    ],
  },
  {
    id: "bancarios",
    title: "Dados Bancários",
    subtitle: "Conta corrente do participante",
    fields: ["banco", "agencia", "agenciaDv", "contaCorrente", "contaDv", "tipoOperacao"],
  },
  {
    id: "deslocamento",
    title: "Deslocamento",
    subtitle: "Tipo de deslocamento e assinatura",
    fields: ["tipoDeslocamento", "aeroportoEmbarque", "assinaturaCidadeUf"],
  },
  {
    id: "revisao",
    title: "Revisão",
    subtitle: "Confira e gere o PDF",
    fields: [],
  },
];