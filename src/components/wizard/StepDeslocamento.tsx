import { useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import type { FormValues } from "@/lib/form-schema";

export function StepDeslocamento() {
  const { register, formState: { errors } } = useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <FormField
        label="Aeroporto de embarque"
        placeholder="Ex.: Aeroporto de Guarulhos (GRU)"
        hint="Em sendo deslocamento terrestre, dispensa o preenchimento."
        {...register("aeroportoEmbarque")}
        error={errors.aeroportoEmbarque?.message}
      />
      <FormField
        label="Cidade/UF para assinatura"
        required
        placeholder="Cidade em que a ficha é assinada"
        hint="Usado na linha de assinatura do documento."
        {...register("assinaturaCidadeUf")}
        error={errors.assinaturaCidadeUf?.message}
      />
    </div>
  );
}