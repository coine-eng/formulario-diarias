import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { MunicipioSelect } from "./MunicipioSelect";
import { AeroportoSelect } from "./AeroportoSelect";
import { ChoiceGroup } from "./ChoiceGroup";
import { tipoDeslocamentoValues, type FormValues } from "@/lib/form-schema";

export function StepDeslocamento() {
  const { control, watch, setValue, formState: { errors } } = useFormContext<FormValues>();
  const tipo = watch("tipoDeslocamento");
  const aereo = tipo === "AÉREO";
  return (
    <div className="grid gap-4">
      <Controller
        control={control}
        name="tipoDeslocamento"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label="Tipo de deslocamento"
            required
            value={field.value}
            onChange={(v) => {
              field.onChange(v);
              if (v !== "AÉREO") setValue("aeroportoEmbarque", "");
            }}
            options={tipoDeslocamentoValues}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="aeroportoEmbarque"
        render={({ field, fieldState }) => (
          <AeroportoSelect
            label="Aeroporto de embarque"
            required={aereo}
            disabled={!aereo}
            value={field.value || ""}
            onChange={field.onChange}
            error={fieldState.error?.message}
            hint={
              aereo
                ? "Selecione o aeroporto — o código IATA é adicionado automaticamente."
                : "Deslocamento terrestre ou meio próprio dispensa o preenchimento."
            }
          />
        )}
      />
      <Controller
        control={control}
        name="assinaturaCidadeUf"
        render={({ field, fieldState }) => (
          <MunicipioSelect
            label="Cidade/UF da assinatura"
            required
            value={field.value}
            onChange={field.onChange}
            placeholder="Cidade em que a ficha é assinada"
            error={fieldState.error?.message ?? errors.assinaturaCidadeUf?.message}
          />
        )}
      />
    </div>
  );
}