import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { ChoiceGroup } from "./ChoiceGroup";
import { maskMoneyBRL } from "@/lib/masks";
import type { FormValues } from "@/lib/form-schema";

export function StepAuxilios() {
  const { control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();

  const recebeAlim = watch("recebeAuxAlimentacao");
  const recebeTransp = watch("recebeAuxTransporte");

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="glass-soft flex flex-col gap-3 rounded-xl p-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-foreground">
          Auxílio alimentação
        </h3>
        <Controller
          control={control}
          name="recebeAuxAlimentacao"
          render={({ field }) => (
            <ChoiceGroup
              label="Recebe?"
              required
              value={field.value}
              options={["SIM", "NÃO"] as const}
              onChange={(v) => {
                field.onChange(v);
                if (v === "NÃO") setValue("valorAuxAlimentacao", "R$ 0,00");
                if (v === "SIM") setValue("valorAuxAlimentacao", "");
              }}
            />
          )}
        />
        <FormField
          label="Valor mensal"
          placeholder="R$ 0,00"
          inputMode="numeric"
          disabled={recebeAlim === "NÃO"}
          value={watch("valorAuxAlimentacao")}
          onChange={(e) =>
            setValue("valorAuxAlimentacao", maskMoneyBRL(e.target.value), {
              shouldValidate: true,
            })
          }
          error={errors.valorAuxAlimentacao?.message}
          hint={
            recebeAlim === "NÃO"
              ? "Se não recebe, o valor é R$ 0,00."
              : recebeAlim === "SIM"
                ? "Informe o valor mensal recebido (deve ser maior que zero)."
                : undefined
          }
        />
      </div>

      <div className="glass-soft flex flex-col gap-3 rounded-xl p-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-foreground">
          Auxílio transporte
        </h3>
        <Controller
          control={control}
          name="recebeAuxTransporte"
          render={({ field }) => (
            <ChoiceGroup
              label="Recebe?"
              required
              value={field.value}
              options={["SIM", "NÃO"] as const}
              onChange={(v) => {
                field.onChange(v);
                if (v === "NÃO") setValue("valorAuxTransporte", "R$ 0,00");
                if (v === "SIM") setValue("valorAuxTransporte", "");
              }}
            />
          )}
        />
        <FormField
          label="Valor mensal"
          placeholder="R$ 0,00"
          inputMode="numeric"
          disabled={recebeTransp === "NÃO"}
          value={watch("valorAuxTransporte")}
          onChange={(e) =>
            setValue("valorAuxTransporte", maskMoneyBRL(e.target.value), {
              shouldValidate: true,
            })
          }
          error={errors.valorAuxTransporte?.message}
          hint={
            recebeTransp === "NÃO"
              ? "Se não recebe, o valor é R$ 0,00."
              : recebeTransp === "SIM"
                ? "Informe o valor mensal recebido (deve ser maior que zero)."
                : undefined
          }
        />
      </div>
    </div>
  );
}