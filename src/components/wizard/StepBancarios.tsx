import { Controller, useFormContext } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { FormField } from "./FormField";
import { BancoSelect } from "./BancoSelect";
import { tipoOperacaoValues, type FormValues } from "@/lib/form-schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";

export function StepBancarios() {
  const { register, control, watch, setValue, formState: { errors } } = useFormContext<FormValues>();
  const usaTipoOperacao = watch("usaTipoOperacao");
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3 rounded-xl border-2 border-yellow-400 bg-black p-4 text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-300" />
        <p className="text-yellow-300 font-semibold">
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
        <div className="md:col-span-3">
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
        <div className="md:col-span-2 flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-foreground">
            <input
              type="checkbox"
              checked={!!usaTipoOperacao}
              onChange={(e) => {
                setValue("usaTipoOperacao", e.target.checked, { shouldValidate: true });
                if (!e.target.checked) setValue("tipoOperacao", "");
              }}
              className="h-4 w-4 accent-primary"
            />
            Utiliza Tipo de Operação
          </label>
        </div>
        {usaTipoOperacao && (
          <div className="md:col-span-6 flex flex-col gap-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tipo de operação<span className="ml-0.5 text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="tipoOperacao"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger className="h-11 rounded-lg border-input bg-input/40">
                    <SelectValue placeholder="Selecione o tipo de operação" />
                  </SelectTrigger>
                  <SelectContent>
                    {tipoOperacaoValues.map((op) => (
                      <SelectItem key={op} value={op}>{op}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.tipoOperacao?.message && (
              <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                <AlertCircle className="h-3.5 w-3.5" /> {errors.tipoOperacao.message}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}