import { Controller, useFormContext } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { FormField } from "./FormField";
import { BancoSelect } from "./BancoSelect";
import type { FormValues } from "@/lib/form-schema";

export function StepBancarios() {
  const { register, control, formState: { errors } } = useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <p className="text-foreground">
          A conta bancária informada deverá ser <strong>conta corrente de titularidade
          do participante</strong>. Não são aceitas contas conjuntas ou poupança.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-6">
        <div className="md:col-span-3">
          <Controller
            control={control}
            name="banco"
            render={({ field, fieldState }) => (
              <BancoSelect
                label="Banco / Código do banco"
                required
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message ?? errors.banco?.message}
              />
            )}
          />
        </div>
        <div className="md:col-span-2">
          <FormField
            label="Agência"
            required
            placeholder="Ex.: 1234"
            inputMode="numeric"
            {...register("agencia")}
            error={errors.agencia?.message}
          />
        </div>
        <FormField
          label="DV"
          hint="Opcional"
          placeholder="Ex.: 0"
          inputMode="numeric"
          {...register("agenciaDv")}
          error={errors.agenciaDv?.message}
        />
        <div className="md:col-span-5">
          <FormField
            label="Conta corrente"
            required
            placeholder="Ex.: 123456-7"
            inputMode="numeric"
            {...register("contaCorrente")}
            error={errors.contaCorrente?.message}
          />
        </div>
        <FormField
          label="DV"
          required
          placeholder="Ex.: 7"
          inputMode="numeric"
          {...register("contaDv")}
          error={errors.contaDv?.message}
        />
      </div>
    </div>
  );
}