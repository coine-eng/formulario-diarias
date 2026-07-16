import { useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { maskPhone } from "@/lib/masks";
import type { FormValues } from "@/lib/form-schema";

export function StepContato() {
  const { register, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="E-mail pessoal"
          type="email"
          required
          placeholder="Endereço de e-mail com @"
          tooltip="Informe um e-mail válido; o envio de bilhetes e comunicados usa este endereço."
          {...register("emailPessoal")}
          error={errors.emailPessoal?.message}
        />
        <FormField
          label="Telefone"
          required
          placeholder="(00) 00000-0000"
          inputMode="tel"
          maxLength={15}
          value={watch("telefone")}
          onChange={(e) =>
            setValue("telefone", maskPhone(e.target.value), { shouldValidate: true })
          }
          error={errors.telefone?.message}
        />
      </div>
      <div className="glass-soft mt-2 rounded-xl p-4">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Contato em caso de emergência
        </h3>
        <div className="grid gap-4 md:grid-cols-[1fr_auto_auto]">
          <FormField
            label="Nome do contato"
            required
            placeholder="Nome completo do contato de emergência"
            tooltip="Informe preferencialmente esposa, esposo, pai, mãe, irmãos ou outro familiar que possa ser contatado em caso de emergência."
            {...register("nomeContatoEmergencia")}
            error={errors.nomeContatoEmergencia?.message}
          />
          <FormField
            label="Tipo de vínculo"
            placeholder="Ex.: Esposa, Filho, Amigo…"
            maxLength={40}
            {...register("tipoVinculo")}
            error={errors.tipoVinculo?.message}
          />
          <FormField
            label="Telefone do contato"
            required
            placeholder="(00) 00000-0000"
            inputMode="tel"
            maxLength={15}
            tooltip="Informe preferencialmente esposa, esposo, pai, mãe, irmãos ou outro familiar que possa ser contatado em caso de emergência."
            value={watch("telefoneContatoEmergencia")}
            onChange={(e) =>
              setValue("telefoneContatoEmergencia", maskPhone(e.target.value), {
                shouldValidate: true,
              })
            }
            error={errors.telefoneContatoEmergencia?.message}
          />
        </div>
      </div>
    </div>
  );
}