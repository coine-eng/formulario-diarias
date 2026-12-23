import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { ChoiceGroup } from "./ChoiceGroup";
import {
  estadoCivilValues,
  etniaValues,
  sexoValues,
  ufValues,
  type FormValues,
} from "@/lib/form-schema";
import { maskCPF, maskPIS } from "@/lib/masks";
import { MunicipioSelect } from "./MunicipioSelect";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";

export function StepPessoais() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <FormField
        label="Nome completo"
        required
        placeholder="Nome completo como consta no RG"
        {...register("nomeCompleto")}
        error={errors.nomeCompleto?.message}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Nome de identificação"
          required
          placeholder="Primeiro nome ou Nome de Guerra"
          {...register("nomeIdentificacao")}
          error={errors.nomeIdentificacao?.message}
        />
        <FormField
          label="CPF"
          required
          placeholder="000.000.000-00"
          inputMode="numeric"
          value={watch("cpf")}
          onChange={(e) =>
            setValue("cpf", maskCPF(e.target.value), { shouldValidate: true })
          }
          error={errors.cpf?.message}
        />
        <FormField
          label="PIS / PASEP"
          required
          placeholder="000.00000.00-0"
          inputMode="numeric"
          value={watch("pisPasep") ?? ""}
          onChange={(e) => {
            const input = e.target;
            const rawVal = input.value;
            const selStart = input.selectionStart ?? rawVal.length;
            const digitsBeforeCursor = rawVal
              .slice(0, selStart)
              .replace(/\D/g, "").length;
            const masked = maskPIS(rawVal);
            setValue("pisPasep", masked, { shouldValidate: true, shouldDirty: true });
            if (typeof window !== "undefined") {
              window.requestAnimationFrame(() => {
                if (document.activeElement !== input) return;
                if (digitsBeforeCursor === 0) {
                  input.setSelectionRange(0, 0);
                  return;
                }
                let seen = 0;
                let pos = masked.length;
                for (let i = 0; i < masked.length; i++) {
                  if (/\d/.test(masked[i])) {
                    seen++;
                    if (seen === digitsBeforeCursor) {
                      pos = i + 1;
                      break;
                    }
                  }
                }
                input.setSelectionRange(pos, pos);
              });
            }
          }}
          error={errors.pisPasep?.message}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-6">
        <div className="md:col-span-3">
          <FormField
            label="Nº do RG"
            required
            placeholder="Ex.: 12.345.678"
            {...register("rgNumero")}
            error={errors.rgNumero?.message}
          />
        </div>
        <div className="md:col-span-2">
          <FormField
            label="Órgão expedidor"
            required
            placeholder="Ex.: SSP"
            {...register("rgOrgao")}
            error={errors.rgOrgao?.message}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            UF<span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Controller
            control={control}
            name="rgUf"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger className="h-11 rounded-lg border-input bg-input/40">
                  <SelectValue placeholder="UF" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {ufValues.map((u) => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.rgUf?.message && (
            <p className="flex items-center gap-1 text-xs font-medium text-destructive">
              <AlertCircle className="h-3.5 w-3.5" /> {errors.rgUf.message}
            </p>
          )}
        </div>
      </div>

      <Controller
        control={control}
        name="estadoCivil"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label="Estado civil"
            required
            value={field.value}
            onChange={field.onChange}
            options={estadoCivilValues}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="etnia"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label="Etnia / Raça"
            required
            value={field.value}
            onChange={field.onChange}
            options={etniaValues}
            error={fieldState.error?.message}
          />
        )}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Nome da mãe"
          required
          placeholder="Nome completo da mãe"
          {...register("nomeMae")}
          error={errors.nomeMae?.message}
        />
        <FormField
          label="Nome do pai"
          placeholder="Nome completo do pai (opcional)"
          hint="Opcional"
          {...register("nomePai")}
          error={errors.nomePai?.message}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <FormField
          label="Data de nascimento"
          type="date"
          required
          placeholder="Ex.: 01/01/1985"
          min={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 75); return d.toISOString().split("T")[0]; })()}
          max={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().split("T")[0]; })()}
          {...register("dataNascimento")}
          error={errors.dataNascimento?.message}
        />
        <Controller
          control={control}
          name="naturalidade"
          render={({ field, fieldState }) => (
            <MunicipioSelect
              label="Naturalidade"
              required
              value={field.value}
              onChange={field.onChange}
              placeholder="Cidade em que nasceu"
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="sexo"
          render={({ field, fieldState }) => (
            <ChoiceGroup
              label="Sexo"
              required
              value={field.value}
              onChange={field.onChange}
              options={sexoValues}
              error={fieldState.error?.message}
            />
          )}
        />
      </div>
    </div>
  );
}