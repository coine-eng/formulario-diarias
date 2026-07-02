import { useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import type { FormValues } from "@/lib/form-schema";

export function StepEvento() {
  const { register, formState: { errors } } = useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <FormField
        label="Temática do evento"
        placeholder="Ex.: Curso de Investigação Criminal"
        required
        {...register("tematica")}
        error={errors.tematica?.message}
      />
      <FormField
        label="Município de atuação"
        placeholder="Ex.: Brasília/DF"
        required
        {...register("municipioAtuacao")}
        error={errors.municipioAtuacao?.message}
      />
    </div>
  );
}