import { Controller, useFormContext } from "react-hook-form";
import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { FormField } from "./FormField";
import { MunicipioSelect } from "./MunicipioSelect";
import { maskCEP } from "@/lib/masks";
import type { FormValues } from "@/lib/form-schema";

export function StepFuncionais() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const lastFetchedRef = useRef<string>("");

  const lookupCep = async (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.length !== 8) return;
    if (lastFetchedRef.current === digits || cepLoading) return;
    lastFetchedRef.current = digits;
    setCepError(null);
    setCepLoading(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error("Falha na consulta");
      const data = await res.json();
      if (data?.erro) {
        setCepError("CEP não localizado. Preencha o endereço manualmente.");
        return;
      }
      if (data.logradouro)
        setValue("rua", data.logradouro, { shouldValidate: true });
      if (data.bairro)
        setValue("bairro", data.bairro, { shouldValidate: true });
      if (data.localidade && data.uf)
        setValue("cidadeUf", `${data.localidade}/${data.uf}`, { shouldValidate: true });
    } catch {
      setCepError("Não foi possível consultar o CEP. Preencha manualmente.");
    } finally {
      setCepLoading(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Órgão de origem"
          required
          placeholder="Ex.: Polícia Civil do Estado"
          {...register("orgaoOrigem")}
          error={errors.orgaoOrigem?.message}
        />
        <FormField
          label="Cargo / Posto / Graduação / Função"
          required
          placeholder="Ex.: Investigador de Polícia"
          {...register("cargo")}
          error={errors.cargo?.message}
        />
        <FormField
          label="E-mail institucional"
          type="email"
          placeholder="Ex.: nome@orgao.gov.br"
          hint="Opcional"
          {...register("emailInstitucional")}
          error={errors.emailInstitucional?.message}
        />
        <FormField
          label="Lotação de origem"
          required
          placeholder="Local onde trabalha atualmente"
          {...register("lotacaoOrigem")}
          error={errors.lotacaoOrigem?.message}
        />
        <Controller
          control={control}
          name="cidadeLotacao"
          render={({ field, fieldState }) => (
            <MunicipioSelect
              label="Cidade de lotação"
              required
              value={field.value}
              onChange={field.onChange}
              placeholder="Cidade onde está lotado"
              error={fieldState.error?.message}
            />
          )}
        />
      </div>

      <div className="glass-soft mt-2 rounded-xl p-4">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Endereço funcional
        </h3>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <div className="relative">
              <FormField
                label="CEP"
                required
                placeholder="00000-000"
                inputMode="numeric"
                value={watch("cep")}
                onChange={(e) => {
                  const masked = maskCEP(e.target.value);
                  setValue("cep", masked, { shouldValidate: true });
                  const digits = masked.replace(/\D/g, "");
                  if (digits.length === 8) void lookupCep(masked);
                  if (digits.length < 8) lastFetchedRef.current = "";
                }}
                onBlur={(e) => void lookupCep(e.target.value)}
                error={errors.cep?.message}
                hint={cepError ?? (cepLoading ? "Consultando CEP…" : undefined)}
              />
              {cepLoading && (
                <Loader2 className="pointer-events-none absolute right-3 top-9 h-4 w-4 animate-spin text-primary" />
              )}
            </div>
          </div>
          <div className="md:col-span-3">
            <FormField
              label="Rua / Avenida"
              required
              placeholder="Ex.: Avenida Brasil"
              {...register("rua")}
              error={errors.rua?.message}
            />
          </div>
          <FormField
            label="Nº"
            required
            placeholder="Nº, 0 ou SN"
            tooltip="Informe o número do imóvel. Aceita 0 ou SN quando sem número."
            {...register("numero")}
            error={errors.numero?.message}
          />
          <div className="md:col-span-2">
            <FormField
              label="Bairro"
              required
              placeholder="Ex.: Centro"
              {...register("bairro")}
              error={errors.bairro?.message}
            />
          </div>
          <div className="md:col-span-2">
            <FormField
              label="Cidade / UF"
              required
              placeholder="Ex.: Brasília/DF"
              {...register("cidadeUf")}
              error={errors.cidadeUf?.message}
            />
          </div>
          <div className="md:col-span-2">
            <FormField
              label="Complemento"
              placeholder="Ex.: Sala 12"
              hint="Opcional"
              {...register("complemento")}
              error={errors.complemento?.message}
            />
          </div>
        </div>
      </div>
    </div>
  );
}