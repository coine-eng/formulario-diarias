import { useEffect } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { FormField } from "./FormField";
import { BancoSelect } from "./BancoSelect";
import { cleanDigits, type FormValues } from "@/lib/form-schema";

export function StepBancarios() {
  const { register, control, watch, setValue, formState: { errors } } =
    useFormContext<FormValues>();
  const banco = watch("banco");
  const isCaixa = !!banco && banco.trim().startsWith("104");

  // Ao trocar o banco, limpa o Tipo de Operação quando não for Caixa
  useEffect(() => {
    if (!isCaixa && watch("tipoOperacao")) {
      setValue("tipoOperacao", "", { shouldValidate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCaixa]);

  const onlyDigits =
    (name: "agencia" | "agenciaDv" | "contaCorrente" | "contaDv" | "tipoOperacao", max: number) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setValue(name, cleanDigits(e.target.value).slice(0, max), { shouldValidate: true });
    };

  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3 rounded-xl border-2 border-yellow-400 bg-black p-4 text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-300" />
        <p className="text-yellow-300 font-semibold">
          A conta bancária informada deverá ser <strong>conta corrente de titularidade
          do participante</strong>. Não são aceitas contas conjuntas ou poupança.
        </p>
      </div>

      {/* Linha 1: Banco / Agência / DV */}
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
            value={watch("agencia") ?? ""}
            onChange={onlyDigits("agencia", 10)}
            error={errors.agencia?.message}
          />
        </div>
        <FormField
          label="DV"
          hint="Opcional"
          placeholder="Ex.: 0"
          inputMode="numeric"
          value={watch("agenciaDv") ?? ""}
          onChange={onlyDigits("agenciaDv", 2)}
          error={errors.agenciaDv?.message}
        />
      </div>

      {/* Linha 2: Conta Corrente / DV / Tipo de Operação */}
      <div className="grid gap-4 md:grid-cols-6">
        <div className="md:col-span-3">
          <FormField
            label="Conta corrente"
            required
            placeholder="Ex.: 1234567"
            inputMode="numeric"
            value={watch("contaCorrente") ?? ""}
            onChange={onlyDigits("contaCorrente", 20)}
            error={errors.contaCorrente?.message}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FormField
            label="DV"
            placeholder="Ex.: 7"
            inputMode="numeric"
            value={watch("contaDv") ?? ""}
            onChange={onlyDigits("contaDv", 2)}
            error={errors.contaDv?.message}
          />
          <p className="flex items-start gap-1 text-xs text-yellow-400">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Se não houver DV, não inserir nada.</span>
          </p>
        </div>
        <div className="md:col-span-2">
          <FormField
            label="Tipo de operação"
            required={isCaixa}
            placeholder={isCaixa ? "Ex.: 001" : "Somente para a Caixa"}
            inputMode="numeric"
            disabled={!isCaixa}
            title="O campo Tipo de Operação é utilizado apenas para contas da Caixa Econômica Federal."
            tooltip={
              isCaixa
                ? "Código da operação da conta na Caixa (ex.: 001 – Conta Corrente PF)."
                : "O campo Tipo de Operação é utilizado apenas para contas da Caixa Econômica Federal."
            }
            value={watch("tipoOperacao") ?? ""}
            onChange={onlyDigits("tipoOperacao", 4)}
            error={errors.tipoOperacao?.message}
          />
        </div>
      </div>
    </div>
  );
}