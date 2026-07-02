import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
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
import { AlertCircle, GraduationCap } from "lucide-react";

export function StepAcademicos() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  const historico = watch("historicoAcademico") ?? [];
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
        <FormField
          label="Curso"
          required
          placeholder="Ex.: Geografia – Bacharelado"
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

      <section className="rounded-xl border border-amber-300/60 bg-amber-100/60 p-4 shadow-sm dark:border-amber-400/30 dark:bg-amber-500/10">
        <header className="mb-3 flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-amber-700 dark:text-amber-300" />
          <h3 className="text-sm font-bold uppercase tracking-wide text-amber-900 dark:text-amber-100">
            Insira os 5 últimos cursos realizados
          </h3>
        </header>
        <p className="mb-4 text-xs text-amber-900/80 dark:text-amber-100/80">
          Preenchimento opcional. Utilize os campos abaixo para registrar seu
          histórico acadêmico recente.
        </p>
        <div className="flex flex-col gap-3">
          {historico.map((_, i) => (
            <div
              key={i}
              className="grid gap-3 rounded-lg bg-background/60 p-3 md:grid-cols-12"
            >
              <div className="flex items-center gap-2 md:col-span-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-900 dark:text-amber-100">
                  {i + 1}
                </span>
              </div>
              <div className="md:col-span-5">
                <FormField
                  label="Curso"
                  placeholder="Ex.: Geografia – Bacharelado"
                  {...register(`historicoAcademico.${i}.curso` as const)}
                  error={errors.historicoAcademico?.[i]?.curso?.message}
                />
              </div>
              <div className="md:col-span-4">
                <FormField
                  label="Instituição"
                  placeholder="Ex.: UnB"
                  {...register(`historicoAcademico.${i}.instituicao` as const)}
                  error={errors.historicoAcademico?.[i]?.instituicao?.message}
                />
              </div>
              <div className="md:col-span-2">
                <FormField
                  label="Ano"
                  placeholder="AAAA"
                  inputMode="numeric"
                  value={watch(`historicoAcademico.${i}.anoConclusao`) ?? ""}
                  onChange={(e) =>
                    setValue(
                      `historicoAcademico.${i}.anoConclusao` as const,
                      maskYear(e.target.value),
                      { shouldValidate: true },
                    )
                  }
                  error={errors.historicoAcademico?.[i]?.anoConclusao?.message}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}