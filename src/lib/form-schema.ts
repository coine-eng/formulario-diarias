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

const simNaoSchema = z
  .enum(["SIM", "NÃO"])
  .or(z.literal(""))
  .refine((v) => v === "SIM" || v === "NÃO", "Selecione uma opção");

const historicoItemSchema = z.object({
  curso: z.string().trim().max(120).optional().or(z.literal("")),
  instituicao: z.string().trim().max(120).optional().or(z.literal("")),
  anoConclusao: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" ||
        (/^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear() + 1),
      "Ano inválido",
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
    .refine((v) => cleanDigits(v).length >= 10, "PIS/PASEP inválido"),
  estadoCivil: z.enum(estadoCivilValues, { message: "Selecione o estado civil" }),
  identidadeOrgaoUf: requiredStr("Informe RG / Órgão / UF", 40),
  etnia: z.enum(etniaValues, { message: "Selecione a etnia/raça" }),
  nomeMae: nomeSchema,
  nomePai: nomeSchema,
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
    }, "É necessário possuir 18 anos completos para prosseguir."),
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
    .max(120)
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
  numero: requiredStr("Nº", 10),
  bairro: requiredStr("Bairro", 80),
  cidadeUf: requiredStr("Cidade/UF", 80),
  complemento: z.string().trim().max(80).optional().or(z.literal("")),

  // Acadêmicos
  escolaridade: z
    .enum(escolaridadeValues)
    .or(z.literal(""))
    .refine((v) => v !== "", "Selecione a escolaridade"),
  curso: requiredStr("Curso", 80),
  instituicao: requiredStr("Instituição", 80),
  anoConclusao: z
    .string()
    .refine(
      (v) => /^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear() + 1,
      "Ano inválido",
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
    .refine((v) => cleanDigits(v).length >= 3, "Agência inválida"),
  agenciaDv: z.string().trim().max(2).optional().or(z.literal("")),
  contaCorrente: z
    .string()
    .refine((v) => cleanDigits(v).length >= 3, "Conta inválida"),
  contaDv: z.string().trim().max(2).min(1, "DV obrigatório"),

  // Deslocamento
  aeroportoEmbarque: z.string().trim().max(160).optional().or(z.literal("")),

  // Assinatura
  assinaturaCidadeUf: requiredStr("Cidade/UF", 80),
});

export type FormValues = z.infer<typeof formSchema>;

export const defaultFormValues: FormValues = {
  tematica: "",
  municipioAtuacao: "",
  nomeCompleto: "",
  nomeIdentificacao: "",
  cpf: "",
  pisPasep: "",
  estadoCivil: "SOLTEIRO",
  identidadeOrgaoUf: "",
  etnia: "BRANCA",
  nomeMae: "",
  nomePai: "",
  dataNascimento: "",
  naturalidade: "",
  sexo: "MASCULINO",
  emailPessoal: "",
  telefone: "",
  nomeContatoEmergencia: "",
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
  escolaridade: "",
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
  recebeAuxAlimentacao: "",
  valorAuxAlimentacao: "R$ 0,00",
  recebeAuxTransporte: "",
  valorAuxTransporte: "R$ 0,00",
  banco: "",
  agencia: "",
  agenciaDv: "",
  contaCorrente: "",
  contaDv: "",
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
      "identidadeOrgaoUf",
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
    fields: ["banco", "agencia", "agenciaDv", "contaCorrente", "contaDv"],
  },
  {
    id: "deslocamento",
    title: "Deslocamento",
    subtitle: "Aeroporto de embarque",
    fields: ["aeroportoEmbarque", "assinaturaCidadeUf"],
  },
  {
    id: "revisao",
    title: "Revisão",
    subtitle: "Confira e gere o PDF",
    fields: [],
  },
];