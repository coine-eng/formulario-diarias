import type { FormValues, StepId } from "@/lib/form-schema";
import { Pencil } from "lucide-react";

type Group = {
  title: string;
  step: StepId;
  rows: [string, string | undefined][];
};

function fmt(v?: string) {
  return v && v.trim() ? v : "—";
}

export function Review({
  values,
  onEdit,
}: {
  values: FormValues;
  onEdit: (s: StepId) => void;
}) {
  const groups: Group[] = [
    {
      title: "Dados do Evento",
      step: "evento",
      rows: [
        ["Temática", values.tematica],
        ["Município de atuação", values.municipioAtuacao],
      ],
    },
    {
      title: "Dados Pessoais",
      step: "pessoais",
      rows: [
        ["Nome completo", values.nomeCompleto],
        ["Nome de identificação", values.nomeIdentificacao],
        ["CPF", values.cpf],
        ["PIS/PASEP", values.pisPasep],
        ["Estado civil", values.estadoCivil],
        ["RG / Órgão / UF", `${values.rgNumero} ${values.rgOrgao}/${values.rgUf}`],
        ["Etnia / Raça", values.etnia],
        ["Nome da mãe", values.nomeMae],
        ["Nome do pai", values.nomePai],
        ["Data de nascimento", values.dataNascimento],
        ["Naturalidade", values.naturalidade],
        ["Sexo", values.sexo],
      ],
    },
    {
      title: "Contato",
      step: "contato",
      rows: [
        ["E-mail pessoal", values.emailPessoal],
        ["Telefone", values.telefone],
        ["Contato de emergência", values.nomeContatoEmergencia],
        ["Telefone de emergência", values.telefoneContatoEmergencia],
      ],
    },
    {
      title: "Dados Profissionais",
      step: "funcionais",
      rows: [
        ["Órgão de origem", values.orgaoOrigem],
        ["Cargo", values.cargo],
        ["E-mail institucional", values.emailInstitucional],
        ["Lotação de origem", values.lotacaoOrigem],
        ["Cidade de lotação", values.cidadeLotacao],
        ["CEP", values.cep],
        ["Rua/Avenida", `${values.rua}, ${values.numero}`],
        ["Bairro", values.bairro],
        ["Cidade/UF", values.cidadeUf],
        ["Complemento", values.complemento],
      ],
    },
    {
      title: "Dados Acadêmicos",
      step: "academicos",
      rows: [
        ["Escolaridade", values.escolaridade],
        ["Curso", values.curso],
        ["Instituição", values.instituicao],
        ["Ano de conclusão", values.anoConclusao],
      ],
    },
    {
      title: "Auxílios",
      step: "auxilios",
      rows: [
        ["Recebe alimentação?", values.recebeAuxAlimentacao],
        ["Valor alimentação", values.valorAuxAlimentacao],
        ["Recebe transporte?", values.recebeAuxTransporte],
        ["Valor transporte", values.valorAuxTransporte],
      ],
    },
    {
      title: "Dados Bancários",
      step: "bancarios",
      rows: [
        ["Banco", values.banco],
        ["Agência", `${values.agencia}${values.agenciaDv ? `-${values.agenciaDv}` : ""}`],
        ["Conta corrente", values.contaDv ? `${values.contaCorrente}-${values.contaDv}` : values.contaCorrente],
        ["Tipo de operação", values.tipoOperacao],
      ],
    },
    {
      title: "Deslocamento",
      step: "deslocamento",
      rows: [
        ["Tipo de deslocamento", values.tipoDeslocamento],
        ["Aeroporto de embarque", values.aeroportoEmbarque],
        ["Cidade/UF da assinatura", values.assinaturaCidadeUf],
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Confira atentamente todas as informações antes de gerar sua ficha.
      </p>
      {groups.map((g) => (
        <section
          key={g.step}
          className="glass-soft overflow-hidden rounded-xl"
        >
          <header className="flex items-center justify-between border-b border-border/50 bg-muted/30 px-4 py-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-foreground">
              {g.title}
            </h3>
            <button
              type="button"
              onClick={() => onEdit(g.step)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
            >
              <Pencil className="h-3 w-3" /> Editar
            </button>
          </header>
          <dl className="grid grid-cols-1 divide-y divide-border/30 sm:grid-cols-2 sm:divide-y-0">
            {g.rows.map(([k, v], i) => (
              <div
                key={k}
                className={`flex flex-col gap-0.5 px-4 py-2.5 sm:border-b sm:border-border/30 ${i % 2 ? "" : "sm:border-r"}`}
              >
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {k}
                </dt>
                <dd className="truncate text-sm text-foreground">{fmt(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}