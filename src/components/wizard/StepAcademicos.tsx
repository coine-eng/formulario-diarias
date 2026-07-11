import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { CursoAutocomplete } from "./CursoAutocomplete";
import { maskYear } from "@/lib/masks";
import { escolaridadeValues, type FormValues } from "@/lib/form-schema";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";

export function StepAcademicos() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  void register;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Escolaridade
            <span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Controller
            control={control}
            name="escolaridade"
            render={({ field }) => (
              <Select
                value={field.value || undefined}
                onValueChange={(v) => field.onChange(v)}
              >
                <SelectTrigger className="h-11 rounded-lg border-input bg-input/40">
                  <SelectValue placeholder="Selecione o nível de escolaridade" />
                </SelectTrigger>
                <SelectContent>
                  {escolaridadeValues.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.escolaridade?.message && (
            <p className="flex items-center gap-1 text-xs font-medium text-destructive">
              <AlertCircle className="h-3.5 w-3.5" /> {errors.escolaridade.message}
            </p>
          )}
        </div>
        <Controller
          control={control}
          name="curso"
          render={({ field }) => (
            <CursoAutocomplete
              label="Curso"
              required
              value={field.value ?? ""}
              onChange={field.onChange}
              error={errors.curso?.message}
            />
          )}
        />
        <FormField
          label="Instituição"
          required
          placeholder="Ex.: Universidade de Brasília"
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
    </div>
  );
}