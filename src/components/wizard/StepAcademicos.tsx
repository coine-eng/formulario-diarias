import { useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { maskYear } from "@/lib/masks";
import type { FormValues } from "@/lib/form-schema";

export function StepAcademicos() {
  const { register, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField
        label="Escolaridade"
        required
        placeholder="Ex.: Superior completo"
        {...register("escolaridade")}
        error={errors.escolaridade?.message}
      />
      <FormField
        label="Curso"
        required
        {...register("curso")}
        error={errors.curso?.message}
      />
      <FormField
        label="Instituição"
        required
        {...register("instituicao")}
        error={errors.instituicao?.message}
      />
      <FormField
        label="Ano de conclusão"
        required
        placeholder="AAAA"
        inputMode="numeric"
        value={watch("anoConclusao")}
        onChange={(e) =>
          setValue("anoConclusao", maskYear(e.target.value), { shouldValidate: true })
        }
        error={errors.anoConclusao?.message}
      />
    </div>
  );
}