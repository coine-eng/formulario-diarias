import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { MunicipioSelect } from "./MunicipioSelect";
import type { FormValues } from "@/lib/form-schema";

export function StepEvento() {
  const { register, control, formState: { errors } } = useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <FormField
        label="Temática do evento"
        placeholder="Nome do evento que irá participar"
        tooltip="Nome do evento que irá participar. Ex.: Curso, Jornada, Feira, Operação…"
        required
        {...register("tematica")}
        error={errors.tematica?.message}
      />
      <Controller
        control={control}
        name="municipioAtuacao"
        render={({ field, fieldState }) => (
          <MunicipioSelect
            label="Município de atuação"
            required
            value={field.value}
            onChange={field.onChange}
            placeholder="Local onde ocorrerá o evento"
            error={fieldState.error?.message}
          />
        )}
      />
    </div>
  );
}